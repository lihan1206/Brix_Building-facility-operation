from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timedelta
from jose import JWTError, jwt
import logging

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = FastAPI(title="楼宇设施运维保养管理软件API", version="1.0.0")

# CORS配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# JWT配置
SECRET_KEY = "your-secret-key-here-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# 数据模型
class LoginRequest(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    token: str
    user: dict

class FacilityBase(BaseModel):
    name: str
    code: str
    category: str
    location: str
    status: str = "normal"
    remark: Optional[str] = None

# 模拟数据库
# 开发环境使用明文密码
USERS_DB = {
    "admin": {
        "username": "admin",
        "password": "123456",  # 明文密码（仅用于开发）
        "name": "管理员",
        "role": "admin"
    },
    "operator": {
        "username": "operator",
        "password": "123456",  # 明文密码（仅用于开发）
        "name": "运维人员",
        "role": "operator"
    },
    "viewer": {
        "username": "viewer",
        "password": "123456",  # 明文密码（仅用于开发）
        "name": "查看人员",
        "role": "viewer"
    }
}

# 简单的密码验证（仅用于开发）
def simple_verify_password(plain_password, stored_password):
    return plain_password == stored_password

FACILITIES_DB = [
    {"id": 1, "name": "中央空调-1", "code": "HVAC-001", "category": "hvac", "location": "A栋1层", "status": "normal", "health": 88, "lastMaintenance": "2024-01-15"},
    {"id": 2, "name": "客梯-1", "code": "ELE-001", "category": "elevator", "location": "A栋", "status": "normal", "health": 95, "lastMaintenance": "2024-01-20"},
    {"id": 3, "name": "消防泵", "code": "FIRE-001", "category": "fire", "location": "地下室", "status": "warning", "health": 75, "lastMaintenance": "2024-01-10"},
]

# 工具函数
def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

# API路由
@app.get("/")
async def root():
    logger.info("Root endpoint accessed")
    return {"message": "楼宇设施运维保养管理软件API", "version": "1.0.0", "status": "running"}

@app.post("/auth/login", response_model=Token)
async def login(request: LoginRequest):
    logger.info(f"Login attempt for user: {request.username}")
    
    user = USERS_DB.get(request.username)
    if not user or not simple_verify_password(request.password, user["password"]):
        logger.warning(f"Failed login attempt for user: {request.username}")
        raise HTTPException(status_code=401, detail="用户名或密码错误")
    
    access_token = create_access_token(data={"sub": user["username"]})
    logger.info(f"User {request.username} logged in successfully")
    
    return {
        "token": access_token,
        "user": {
            "username": user["username"],
            "name": user["name"],
            "role": user["role"]
        }
    }

@app.get("/auth/user")
async def get_user():
    return {
        "username": "admin",
        "name": "管理员",
        "role": "admin"
    }

@app.get("/dashboard")
async def get_dashboard():
    logger.info("Dashboard data requested")
    return {
        "stats": {
            "total": 1256,
            "healthy": 1089,
            "warning": 155,
            "fault": 12
        },
        "trend": {
            "labels": ["周一", "周二", "周三", "周四", "周五", "周六", "周日"],
            "data": [85, 87, 86, 88, 90, 89, 91]
        }
    }

@app.get("/facilities")
async def get_facilities(category: Optional[str] = None, status: Optional[str] = None):
    logger.info(f"Facilities requested - category: {category}, status: {status}")
    
    facilities = FACILITIES_DB
    
    if category:
        facilities = [f for f in facilities if f["category"] == category]
    
    if status:
        facilities = [f for f in facilities if f["status"] == status]
    
    return {
        "total": len(facilities),
        "data": facilities
    }

@app.get("/facilities/{facility_id}")
async def get_facility(facility_id: int):
    logger.info(f"Facility detail requested - id: {facility_id}")
    
    facility = next((f for f in FACILITIES_DB if f["id"] == facility_id), None)
    if not facility:
        raise HTTPException(status_code=404, detail="设施不存在")
    
    return facility

@app.post("/facilities")
async def create_facility(facility: FacilityBase):
    logger.info(f"Creating new facility: {facility.name}")
    
    new_facility = {
        "id": len(FACILITIES_DB) + 1,
        **facility.dict(),
        "health": 100,
        "lastMaintenance": datetime.now().strftime("%Y-%m-%d")
    }
    FACILITIES_DB.append(new_facility)
    
    logger.info(f"Facility created successfully - id: {new_facility['id']}")
    return new_facility

@app.put("/facilities/{facility_id}")
async def update_facility(facility_id: int, facility: FacilityBase):
    logger.info(f"Updating facility - id: {facility_id}")
    
    for i, f in enumerate(FACILITIES_DB):
        if f["id"] == facility_id:
            FACILITIES_DB[i].update(facility.dict())
            logger.info(f"Facility updated successfully - id: {facility_id}")
            return FACILITIES_DB[i]
    
    raise HTTPException(status_code=404, detail="设施不存在")

@app.delete("/facilities/{facility_id}")
async def delete_facility(facility_id: int):
    logger.info(f"Deleting facility - id: {facility_id}")
    
    for i, f in enumerate(FACILITIES_DB):
        if f["id"] == facility_id:
            FACILITIES_DB.pop(i)
            logger.info(f"Facility deleted successfully - id: {facility_id}")
            return {"message": "删除成功"}
    
    raise HTTPException(status_code=404, detail="设施不存在")

@app.get("/maintenance/plans")
async def get_maintenance_plans():
    logger.info("Maintenance plans requested")
    return {
        "total": 3,
        "data": [
            {"id": 1, "facilityName": "中央空调-1", "description": "定期清洗过滤网", "date": "2024-02-05", "status": "pending", "person": "张三"},
            {"id": 2, "facilityName": "客梯-1", "description": "电梯年检维护", "date": "2024-02-03", "status": "ongoing", "person": "李四"},
        ]
    }

@app.get("/faults/orders")
async def get_fault_orders():
    logger.info("Fault orders requested")
    return {
        "total": 4,
        "data": [
            {"id": 1, "code": "FO-2024-001", "facilityName": "中央空调-1", "description": "空调不制冷", "status": "pending", "priority": "high", "reporter": "张三", "createTime": "2024-02-03 10:30"},
            {"id": 2, "code": "FO-2024-002", "facilityName": "客梯-1", "description": "电梯异响", "status": "assigned", "priority": "medium", "reporter": "李四", "createTime": "2024-02-03 09:15"},
        ]
    }

@app.get("/energy")
async def get_energy_data():
    logger.info("Energy data requested")
    return {
        "overview": {
            "electric": {"value": 12580, "unit": "kWh", "trend": -5},
            "water": {"value": 3240, "unit": "m³", "trend": -3},
            "gas": {"value": 856, "unit": "m³", "trend": 2},
            "cost": {"value": 45680, "unit": "元", "trend": -4}
        },
        "trend": {
            "labels": ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00", "24:00"],
            "electric": [1200, 1100, 1500, 1800, 1600, 1400, 1300],
            "water": [320, 280, 350, 400, 380, 360, 340]
        }
    }

@app.get("/reports")
async def get_reports():
    logger.info("Reports requested")
    return {
        "total": 2,
        "data": [
            {"id": 1, "name": "2024年1月设施统计报表", "type": "设施统计", "createTime": "2024-01-31 10:30", "creator": "管理员"},
            {"id": 2, "name": "2024年1月保养记录报表", "type": "保养记录", "createTime": "2024-01-31 11:00", "creator": "管理员"},
        ]
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8126)

from dotenv import load_dotenv
load_dotenv()
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from evaluate_model import predict_image
from admin_users import add_user, deactivate_user, reactivate_user
import shutil
import os


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class UserCreate(BaseModel):
    email: str
    password: str
    full_name: str
    role: str = "staff"

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# AI ROUTE
@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    file_path = os.path.join(UPLOAD_DIR, file.filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return predict_image(file_path)


# ADD USER
@app.post("/admin/add-user")
async def api_add_user(user: UserCreate):
    try:
        result = add_user(
            user.email,
            user.password,
            user.full_name,
            user.role
        )
        return {
            "message": "User added successfully",
            "user_id": result.user.id
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# DEACTIVATE USER
@app.patch("/admin/deactivate-user/{user_id}")
async def api_deactivate_user(user_id: str):
    try:
        deactivate_user(user_id)
        return {"message": "User deactivated successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# REACTIVATE USER
@app.patch("/admin/reactivate-user/{user_id}")
async def api_reactivate_user(user_id: str):
    try:
        reactivate_user(user_id)
        return {"message": "User reactivated successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
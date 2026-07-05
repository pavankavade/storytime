from fastapi import FastAPI, UploadFile, File
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import shutil
import os
import subprocess
import tempfile
from datetime import datetime

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

VOICEOVERS_DIR = r"D:\Storytime With Sakshi\short_1_thirsty_crow\voiceovers"
os.makedirs(VOICEOVERS_DIR, exist_ok=True)

@app.get("/api/recordings")
async def get_recordings():
    try:
        files = []
        for f in os.listdir(VOICEOVERS_DIR):
            if f.endswith(('.webm', '.wav')):
                path = os.path.join(VOICEOVERS_DIR, f)
                files.append({
                    "filename": f,
                    "url": f"http://127.0.0.1:8000/voiceovers/{f}",
                    "path": path,
                    "created_at": os.path.getctime(path)
                })
        files.sort(key=lambda x: x["created_at"], reverse=True)
        return {"status": "success", "recordings": files}
    except Exception as e:
        return JSONResponse(status_code=500, content={"status": "error", "message": str(e)})

@app.post("/api/save-recording")
async def save_recording(audio: UploadFile = File(...)):
    try:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"voiceover_{timestamp}.webm"
        file_path = os.path.join(VOICEOVERS_DIR, filename)
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(audio.file, buffer)
            
        return {
            "status": "success", 
            "filename": filename, 
            "path": file_path,
            "url": f"http://127.0.0.1:8000/voiceovers/{filename}"
        }
    except Exception as e:
        return JSONResponse(status_code=500, content={"status": "error", "message": str(e)})

@app.delete("/api/recordings/{filename}")
async def delete_recording(filename: str):
    try:
        file_path = os.path.join(VOICEOVERS_DIR, filename)
        if os.path.exists(file_path):
            os.remove(file_path)
            return {"status": "success"}
        return JSONResponse(status_code=404, content={"status": "error", "message": "File not found"})
    except Exception as e:
        return JSONResponse(status_code=500, content={"status": "error", "message": str(e)})

@app.delete("/api/recordings")
async def delete_all_recordings():
    try:
        for f in os.listdir(VOICEOVERS_DIR):
            if f.endswith(('.webm', '.wav')):
                file_path = os.path.join(VOICEOVERS_DIR, f)
                if os.path.exists(file_path):
                    os.remove(file_path)
        return {"status": "success"}
    except Exception as e:
        return JSONResponse(status_code=500, content={"status": "error", "message": str(e)})

@app.post("/api/enhance-recording")
async def enhance_recording(data: dict):
    filename = data.get("filename")
    if not filename:
        return JSONResponse(status_code=400, content={"status": "error", "message": "No filename provided"})
    
    source_path = os.path.join(VOICEOVERS_DIR, filename)
    if not os.path.exists(source_path):
        return JSONResponse(status_code=404, content={"status": "error", "message": "File not found"})
        
    try:
        with tempfile.TemporaryDirectory() as temp_dir:
            input_dir = os.path.join(temp_dir, "input")
            output_dir = os.path.join(temp_dir, "output")
            os.makedirs(input_dir)
            os.makedirs(output_dir)
            
            base_name = os.path.splitext(filename)[0]
            wav_filename = f"{base_name}.wav"
            temp_wav_path = os.path.join(input_dir, wav_filename)
            
            subprocess.run(["ffmpeg", "-y", "-i", source_path, "-ar", "44100", temp_wav_path], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            
            python_exe = r"C:\Users\qwert\AppData\Local\Programs\Python\Python312\python.exe"
            resemble_dir = r"D:\Storytime With Sakshi\resemble-enhance"
            
            print(f"Running audio enhancement for {filename}...")
            subprocess.run([python_exe, "-m", "resemble_enhance.enhancer", input_dir, output_dir], cwd=resemble_dir, check=True)
            
            enhanced_filename = f"{base_name}_enhanced.wav"
            final_enhanced_path = os.path.join(VOICEOVERS_DIR, enhanced_filename)
            
            enhanced_temp_path = os.path.join(output_dir, wav_filename)
            if not os.path.exists(enhanced_temp_path):
                raise Exception("Enhancement failed, output file not found")
                
            shutil.move(enhanced_temp_path, final_enhanced_path)
            
            return {
                "status": "success",
                "filename": enhanced_filename,
                "url": f"http://127.0.0.1:8000/voiceovers/{enhanced_filename}"
            }
    except subprocess.CalledProcessError as e:
        print(f"Process failed: {e}")
        return JSONResponse(status_code=500, content={"status": "error", "message": "Audio enhancement process failed."})
    except Exception as e:
        print(f"Error: {e}")
        return JSONResponse(status_code=500, content={"status": "error", "message": str(e)})

app.mount("/voiceovers", StaticFiles(directory=VOICEOVERS_DIR), name="voiceovers")
if __name__ == "__main__":
    import uvicorn
    print("Storytime Creator Backend running at http://127.0.0.1:8000")
    uvicorn.run(app, host="127.0.0.1", port=8000)

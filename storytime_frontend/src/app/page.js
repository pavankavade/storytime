"use client";

import { useState, useRef, useEffect } from 'react';

const segmentsData = [
  { start: 0, end: 10, text: "उन्हाळ्याचे दिवस होते.<br>एका कावळ्याला खूप तहान लागली होती.<br>त्याने सगळीकडे पाणी शोधले.<br>पण त्याला कुठेच पाणी मिळाले नाही." },
  { start: 10, end: 20, text: "शेवटी, त्याला एका बागेत एक माठ दिसला.<br>तो तिथे गेला.<br>पण माठात पाणी खूप कमी होते.<br>त्याची चोच पाण्यापर्यंत पोहोचत नव्हती." },
  { start: 20, end: 30, text: "त्याला एक युक्ती सुचली.<br>त्याने आजूबाजूला पडलेले खडे पाहिले.<br>त्याने एक-एक खडा उचलला आणि माठात टाकला." },
  { start: 30, end: 40, text: "हळूहळू पाणी वर आले.<br>कावळ्याने पाणी प्यायले आणि तो आनंदाने उडून गेला.<br><br>तात्पर्य: इच्छा तिथे मार्ग." }
];

export default function Home() {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [recordings, setRecordings] = useState([]);
  
  const startTimeRef = useRef(null);
  const reqFrameRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const videoRef = useRef(null);
  
  const TOTAL_DURATION = 42;

  // Fetch existing recordings on mount
  useEffect(() => {
    fetch('http://127.0.0.1:8000/api/recordings')
      .then(res => res.json())
      .then(data => {
        if (data.status === 'success') {
          setRecordings(data.recordings);
        }
      })
      .catch(err => console.error("Error fetching recordings:", err));
  }, []);

  useEffect(() => {
    if (isRunning) {
      const update = (timestamp) => {
        if (!startTimeRef.current) startTimeRef.current = timestamp;
        const currentElapsed = (timestamp - startTimeRef.current) / 1000;
        
        if (currentElapsed > TOTAL_DURATION) {
            stopRecording();
            return;
        }
        
        setElapsed(currentElapsed);
        
        const activeIndex = segmentsData.findIndex(seg => currentElapsed >= seg.start && currentElapsed < seg.end);
        if (activeIndex !== -1) {
            const el = document.getElementById(`segment-${activeIndex}`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
        
        reqFrameRef.current = requestAnimationFrame(update);
      };
      reqFrameRef.current = requestAnimationFrame(update);
    } else {
        if (reqFrameRef.current) cancelAnimationFrame(reqFrameRef.current);
    }
    
    return () => {
        if (reqFrameRef.current) cancelAnimationFrame(reqFrameRef.current);
    };
  }, [isRunning]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = e => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const localUrl = URL.createObjectURL(audioBlob);

        const formData = new FormData();
        formData.append('audio', audioBlob, 'voiceover.webm');

        try {
            const response = await fetch('http://127.0.0.1:8000/api/save-recording', {
                method: 'POST',
                body: formData
            });
            const result = await response.json();
            if (result.status === 'success') {
                setRecordings(prev => [{
                    filename: result.filename,
                    url: result.url,
                    path: result.path
                }, ...prev]);
            }
        } catch (err) {
            console.error("Failed to upload to backend", err);
            setRecordings(prev => [{ url: localUrl, path: null, filename: "Unsaved Take" }, ...prev]);
        }
        
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(t => t.stop());
        }
      };

      mediaRecorder.start();
      
      if (videoRef.current) {
          videoRef.current.currentTime = 0;
          videoRef.current.play();
      }

      startTimeRef.current = null;
      setElapsed(0);
      setIsRunning(true);
    } catch (err) {
      console.error(err);
      alert("Could not start recording. Check mic permissions.");
    }
  };

  const stopRecording = () => {
    setIsRunning(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (videoRef.current) {
        videoRef.current.pause();
    }
  };

  const resetState = () => {
    stopRecording();
    setElapsed(0);
    const box = document.getElementById('prompterBox');
    if (box) box.scrollTo({ top: 0, behavior: 'smooth' });
    if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
    }
  };

  const deleteRecording = async (filename, index) => {
    if (filename && filename !== "Unsaved Take") {
        try {
            await fetch(`http://127.0.0.1:8000/api/recordings/${filename}`, { method: 'DELETE' });
        } catch (err) {
            console.error(err);
        }
    }
    setRecordings(prev => prev.filter((_, i) => i !== index));
  };

  const deleteAllRecordings = async () => {
    if (!confirm("Are you sure you want to delete all takes permanently?")) return;
    try {
        await fetch('http://127.0.0.1:8000/api/recordings', { method: 'DELETE' });
    } catch (err) {
        console.error("Failed to delete all", err);
    }
    recordings.forEach(r => URL.revokeObjectURL(r.url));
    setRecordings([]);
  };

  const handleAudioPlay = (e) => {
    if (isRunning) stopRecording();
    if (videoRef.current) {
      videoRef.current.currentTime = e.target.currentTime;
      videoRef.current.play();
    }
  };

  const handleAudioPause = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const handleAudioSeeked = (e) => {
    if (videoRef.current) {
      videoRef.current.currentTime = e.target.currentTime;
    }
  };

  const progressPercent = Math.min((elapsed / TOTAL_DURATION) * 100, 100);
  const secondsStr = Math.floor(elapsed).toString().padStart(2, '0');

  return (
    <div className="layout-wrapper">
      
      {/* Left Panel: Video Preview */}
      <aside className="video-panel">
        <h2 style={{ textAlign: 'center' }}>Preview</h2>
        <video 
            ref={videoRef} 
            src="/video.mp4" 
            muted 
            playsInline 
            style={{ width: '100%', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}
        />
        <div style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#94a3b8', textAlign: 'center' }}>
            Video plays automatically in sync with the teleprompter.
        </div>
      </aside>

      {/* Middle Panel: Teleprompter */}
      <div className="app-container">
        <header>
          <h1>🎙️ Storytime Shorts Creator</h1>
          <div className="controls">
            <button 
                onClick={isRunning ? stopRecording : startRecording} 
                className="primary-btn"
                style={{ background: isRunning ? '#ef4444' : '' }}
            >
              {isRunning ? 'Stop Recording' : 'Start Prompter & Record'}
            </button>
            <button onClick={resetState} className="secondary-btn">Reset</button>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progressPercent}%` }}></div>
          </div>
          <div className="timer">00:{secondsStr}</div>
        </header>

        <main className="prompter-box" id="prompterBox">
          {segmentsData.map((seg, i) => {
            const isActive = elapsed >= seg.start && elapsed < seg.end;
            return (
              <div 
                key={i} 
                id={`segment-${i}`}
                className={`script-segment ${isActive ? 'active' : ''}`}
                dangerouslySetInnerHTML={{ __html: seg.text }}
              />
            );
          })}
          <div style={{ height: '40vh' }}></div>
        </main>
      </div>

      {/* Right Panel: Takes */}
      <aside className="recordings-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>
            <h2 style={{ borderBottom: 'none', marginBottom: 0, paddingBottom: 0 }}>Takes</h2>
            {recordings.length > 0 && (
                <button onClick={deleteAllRecordings} style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem', background: 'rgba(239, 68, 68, 0.2)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', cursor: 'pointer' }}>
                    Delete All
                </button>
            )}
        </div>
        <div className="recordings-list">
          {recordings.map((rec, i) => {
            return (
              <div key={i} className="recording-item">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong style={{ fontSize: '1.1rem', color: '#e2e8f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={rec.filename || `Take`}>
                      {rec.filename || `Take ${recordings.length - i}`}
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: rec.path ? '#10b981' : '#ef4444', minWidth: '50px', textAlign: 'right' }}>
                    {rec.path ? '✓ Saved' : '❌ Failed'}
                  </span>
                </div>
                <audio 
                  controls 
                  src={rec.url} 
                  onPlay={handleAudioPlay}
                  onPause={handleAudioPause}
                  onSeeked={handleAudioSeeked}
                />
                {rec.path && (
                  <div style={{ fontSize: '0.7rem', color: '#64748b', wordBreak: 'break-all' }}>
                    Path: {rec.path}
                  </div>
                )}
                <div className="recording-actions">
                  <button onClick={() => deleteRecording(rec.filename, i)} className="btn-delete">Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}

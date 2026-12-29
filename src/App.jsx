import ShowYouTubePlayer from './YouTubePlayer.jsx'
import {useState, useEffect, useRef} from "react";

function App() {

  const [videoId, setVideoId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [serverStatus, setServerStatus] = useState('checking');
  const [playbackCommand, setPlaybackCommand] = useState(null);
  const socketRef = useRef(null); 

  useEffect(() => {
    fetch("/api/health")
      .then(response => {
        if (response.ok) {
          return response.json();
        } else {
          throw new Error('Health check failed');
        }
      })
      .then (data => {
          console.log(data)
          if (data.status === 'ok') {
            setServerStatus('online');
          } else {
            throw new Error('Status not ok');
          }
      })
      .catch(error => {
        console.error('Error:', error);
        setServerStatus('error');
      })
  }, []);

  useEffect(() => {
    const ws = new WebSocket('ws://localhost:3001/ws');
    socketRef.current = ws;
    ws.onopen = (event) => {
    console.log('Connected');
    };
    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === 'video-change' && message.videoId && typeof message.videoId === 'string') {
          setVideoId(message.videoId);
          setPlaybackCommand(null); 
        } else if ((message.type === 'play' || message.type === 'pause') && message.videoId !== '' && typeof message.videoId === 'string') {
          setPlaybackCommand({...message, receivedAt: performance.now()});
          console.log(`Playback action received: ${message.type} for videoId: ${message.videoId}`);
        } else {
          throw new Error('Invalid message format');
        }
        console.log('Message from server:', message);
      } catch (error) {
        console.error('Error parsing message:', error);
      }
    }
    return () => {
    ws.close();
    socketRef.current = null;
    }
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    const submittedLink = new FormData(event.currentTarget).get('videoLink');
    
    try {
      const currentUrl = new URL(submittedLink);
      let cleanId = currentUrl.searchParams.get('v');
      if (currentUrl.hostname !== 'www.youtube.com' && currentUrl.hostname !== 'youtube.com') {
        if (currentUrl.hostname !== 'youtu.be') {
          throw new Error('It is not a YouTube link');
        } else {
          cleanId = currentUrl.pathname.slice(1);
        }
      }
      if (!cleanId) {
        throw new Error('Invalid YouTube link');
      }
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({ type: 'video-change', videoId: cleanId }));
      } else {
        throw new Error('WebSocket is not open');
      }
      setVideoId(cleanId);
      setErrorMessage('');
      event.currentTarget.reset();
    } catch (error) {
      setErrorMessage(error.message);
      return;
    } 
  }

  function handlePlaybackAction(action) {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(action));
    } else {
      setErrorMessage('WebSocket is not open. Cannot send playback action.');
      return;
    }
  }

  return (
    <>
      <section id="player" className="player-section">
        <p>Server: {serverStatus}</p>
        <p>Enter a YouTube video link:</p>
        <form id="videoForm" onSubmit={handleSubmit}>
          <input type="text" id="videoLink" name="videoLink" />
          <button type="submit">Submit</button>
        </form>
        { errorMessage && <p>{errorMessage}</p> }
        <ShowYouTubePlayer videoId={videoId} key={videoId} onPlaybackAction={handlePlaybackAction} playbackCommand={playbackCommand} />
      </section>
    </>
  )
}

export default App

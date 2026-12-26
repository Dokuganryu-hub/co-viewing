import ShowYouTubePlayer from './YouTubePlayer.jsx'
import {useState, useEffect} from "react";

function App() {

  const [videoId, setVideoId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [serverStatus, setServerStatus] = useState('checking'); 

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
    ws.onopen = (event) => {
    console.log('Connected');
    ws.send('Hello Server!');
    };
    ws.onmessage = (event) => {
      console.log('Message from server ', event.data);
    }
    return () => {
    ws.close();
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
      setVideoId(cleanId);
      setErrorMessage('');
      event.currentTarget.reset();
    } catch (error) {
      setErrorMessage(error.message);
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
        <ShowYouTubePlayer videoId={videoId} key={videoId} />
      </section>
    </>
  )
}

export default App

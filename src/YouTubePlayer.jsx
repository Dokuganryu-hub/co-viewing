import { useState, useEffect, useRef } from 'react';

function ShowYouTubePlayer({ videoId, onPlaybackAction, playbackCommand }) {
    const [isPlayerReady, setPlayerReady] = useState(false);
    const [isPlaying, setPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const iframeRef = useRef(null);
    const ytPlayerRef = useRef(null);

    useEffect(() => {
        if(!videoId) return;
        let cancelled = false;
        window.youtubeApiReady
        .then((YT) => {
            if (cancelled) return;
            if(!ytPlayerRef.current && iframeRef.current){
                ytPlayerRef.current = new YT.Player(iframeRef.current, {
                    events: {
                        'onReady': (event) => { setPlayerReady(true) },
                        'onStateChange': onPlayerStateChange
                    }
                })
            }
        });
        return () => {
            cancelled = true;
            ytPlayerRef.current?.destroy();
            ytPlayerRef.current = null;
        }
    }, [videoId]);

    useEffect(() => {
        if (!isPlayerReady) return;
        const interval = setInterval(() => {setCurrentTime(ytPlayerRef.current.getCurrentTime())}, 1000);
        return () => clearInterval(interval);
    }, [isPlayerReady]);

    useEffect(() => {
        if (!isPlayerReady || !playbackCommand || !ytPlayerRef.current) return;
        if (playbackCommand.videoId !== videoId) return;
        if (!Number.isFinite(playbackCommand.time) || playbackCommand.time < 0) return;
        const dif =  (performance.now() - playbackCommand.receivedAt) / 1000;
        const newTime = playbackCommand.type === 'pause' ? playbackCommand.time : playbackCommand.time + dif;
        ytPlayerRef.current.seekTo(newTime, true);
        if (playbackCommand.type === 'pause') ytPlayerRef.current.pauseVideo();
        else if (playbackCommand.type === 'play') ytPlayerRef.current.playVideo();
    }, [playbackCommand, isPlayerReady, videoId]);

    function onPlayerStateChange(event) {
        if (event.data == YT.PlayerState.PLAYING) {
            setPlaying(true);
        } else if (event.data == YT.PlayerState.PAUSED || event.data == YT.PlayerState.ENDED){
            setPlaying(false);
        }
    }

    function formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
    }

    if (videoId === '') {
        return null;
    }

    function handlePlayPause() {
        if (ytPlayerRef.current.getPlayerState() == YT.PlayerState.PLAYING) {
            ytPlayerRef.current.pauseVideo();
            onPlaybackAction({
                type: 'pause',
                videoId,
                time: ytPlayerRef.current.getCurrentTime()
            });
        } else {
            ytPlayerRef.current.playVideo();
            onPlaybackAction({
                type: 'play',
                videoId,
                time: ytPlayerRef.current.getCurrentTime()
            });
        }
    }

    return (

    <div className="youtube-player">
            <iframe width="560" height="315"
            ref={iframeRef}
            src={`https://www.youtube.com/embed/${videoId}?enablejsapi=1`} 
            title="YouTube video player" 
            frameBorder="0" 
            allow="accelerometer; 
            autoplay; 
            clipboard-write; 
            encrypted-media; 
            gyroscope; 
            picture-in-picture; 
            web-share" referrerPolicy="strict-origin-when-cross-origin" 
            allowFullScreen>
            </iframe>
            {!isPlayerReady ? null : <button className="videoBtn" onClick={handlePlayPause}>{isPlaying ? 'Pause' : 'Play'}</button>}
            <div>Current video time: {formatTime(currentTime)}</div>
    </div>
  );
}

export default ShowYouTubePlayer;
// Wavesurfer for waveform only
const ws = WaveSurfer.create({
  container:'#waveform',
  height:150,
  waveColor:'#90a4ae',
  progressColor:'#2962ff'
});

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let soundTouch = null;
let simpleFilter = null;
let scriptNode = null;
let currentTrack = null;
let isPlaying = false;

const playlist = [{"title": "Leçon 5-Let's groove-Arnaud Martin.mp3", "file": "assets/Leçon 5-Let's groove-Arnaud Martin.mp3"}, {"title": "Leçon 3-Sur la ligne de départ duo V2.mp3", "file": "assets/Leçon 3-Sur la ligne de départ duo V2.mp3"}, {"title": "Leçon 7-Dis sonnes duos croches .mp3", "file": "assets/Leçon 7-Dis sonnes duos croches .mp3"}, {"title": "Leçon 3-Rock sur le do VCQ.m4a", "file": "assets/Leçon 3-Rock sur le do VCQ.m4a"}, {"title": "Leçon 4-Funky mix V2.m4a", "file": "assets/Leçon 4-Funky mix V2.m4a"}, {"title": "Leçon 2-Trois notes à deux VCQ.mp3", "file": "assets/Leçon 2-Trois notes à deux VCQ.mp3"}, {"title": "Leçon 2-Mon premier concert VCQ.m4a", "file": "assets/Leçon 2-Mon premier concert VCQ.m4a"}, {"title": "Leçon 6-Zouk cuivré VCQ.mp3", "file": "assets/Leçon 6-Zouk cuivré VCQ.mp3"}, {"title": "Leçon 5-Récap VCQ.mp3", "file": "assets/Leçon 5-Récap VCQ.mp3"}, {"title": "Leçon 6-Berceuse-Valse V2.mp3", "file": "assets/Leçon 6-Berceuse-Valse V2.mp3"}];
const playlistDiv = document.getElementById('playlist');

const speedSlider = document.getElementById('speedSlider');
const pitchSlider = document.getElementById('pitchSlider');
const speedVal = document.getElementById('speedVal');
const pitchVal = document.getElementById('pitchVal');

// Build playlist UI
playlist.forEach((track, index) => {
  const row = document.createElement('div');
  row.className = 'playlist-item';
  const title = document.createElement('span');
  title.textContent = track.title;
  const playButton = document.createElement('button');
  playButton.className = 'btn small';
  playButton.textContent = '▶️';
  playButton.onclick = (e) => {
    e.stopPropagation();
    loadTrack(index, true);
  };
  row.onclick = () => loadTrack(index, true);
  row.appendChild(title);
  row.appendChild(playButton);
  playlistDiv.appendChild(row);
});

// Core: load + process through SoundTouch
async function loadTrack(index, autoplay=false) {
  const track = playlist[index];
  currentTrack = index;

  stopPlayback();

  const resp = await fetch(track.file);
  const buf = await resp.arrayBuffer();
  const decoded = await audioCtx.decodeAudioData(buf);

  ws.load(track.file);

  soundTouch = new soundtouch.SoundTouch(audioCtx.sampleRate);
  soundTouch.tempo = parseFloat(speedSlider.value);
  soundTouch.pitchSemitones = parseInt(pitchSlider.value);

  const bufferSource = new soundtouch.BufferSource(soundTouch, decoded);
  simpleFilter = new soundtouch.SimpleFilter(bufferSource, soundTouch);

  scriptNode = audioCtx.createScriptProcessor(1024, 1, 1);
  scriptNode.onaudioprocess = (e) => {
    const out = e.outputBuffer.getChannelData(0);
    const samples = simpleFilter.extract(1024);
    if (!samples || samples.length === 0) {
      stopPlayback();
    } else {
      out.set(samples);
    }
  };
  scriptNode.connect(audioCtx.destination);

  if (autoplay) {
    play();
  }
}

function play() {
  if (!scriptNode) {
    if (playlist.length > 0) {
      loadTrack(0, true);
    }
    return;
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  isPlaying = true;
}

function pause() {
  if (audioCtx.state === 'running') {
    audioCtx.suspend();
  }
  isPlaying = false;
}

function stopPlayback() {
  if (scriptNode) {
    try { scriptNode.disconnect(); } catch(e) {}
    scriptNode = null;
  }
  isPlaying = false;
}

// UI controls
document.getElementById('playBtn').onclick = play;
document.getElementById('pauseBtn').onclick = pause;
document.getElementById('stopBtn').onclick = () => {
  stopPlayback();
};

// mini-player
document.getElementById('miniPlay').onclick = play;
document.getElementById('miniPause').onclick = pause;

// Sliders
speedSlider.oninput = () => {
  const v = parseFloat(speedSlider.value);
  speedVal.textContent = v.toFixed(2);
  if (soundTouch) soundTouch.tempo = v;
};
pitchSlider.oninput = () => {
  const s = parseInt(pitchSlider.value);
  pitchVal.textContent = s;
  if (soundTouch) soundTouch.pitchSemitones = s;
};

// Ajouter un fichier utilisateur
document.getElementById('addAudioBtn').onclick = () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'audio/*';
  input.onchange = () => {
    const file = input.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const track = { title: file.name, file: url };
    playlist.push(track);

    const row = document.createElement('div');
    row.className = 'playlist-item';
    const title = document.createElement('span');
    title.textContent = track.title;
    const playButton = document.createElement('button');
    playButton.className = 'btn small';
    playButton.textContent = '▶️';
    playButton.onclick = (e) => {
      e.stopPropagation();
      loadTrack(playlist.length - 1, true);
    };
    row.onclick = () => loadTrack(playlist.length - 1, true);
    row.appendChild(title);
    row.appendChild(playButton);
    playlistDiv.appendChild(row);
  };
  input.click();
};

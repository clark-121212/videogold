// Upload functionality
const uploadArea = document.getElementById('uploadArea');
const videoInput = document.getElementById('videoInput');
const uploadBtn = document.getElementById('uploadBtn');
const fileInfo = document.getElementById('fileInfo');
const videosList = document.getElementById('videosList');
const uploadProgress = document.getElementById('uploadProgress');
const progressBar = document.getElementById('progress');
const uploadStatus = document.getElementById('uploadStatus');

let selectedFile = null;

// Click to select file
uploadArea.addEventListener('click', () => {
  videoInput.click();
});

// Handle file selection
videoInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    handleFileSelect(file);
  }
});

// Drag and drop
uploadArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => {
  uploadArea.classList.remove('drag-over');
});

uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('video/')) {
    handleFileSelect(file);
  } else {
    alert('Please drop a valid video file');
  }
});

function handleFileSelect(file) {
  if (file.size > 1 * 1024 * 1024 * 1024) {
    alert('File size exceeds 1GB limit');
    return;
  }

  if (!file.type.startsWith('video/')) {
    alert('Please select a video file');
    return;
  }

  selectedFile = file;
  document.getElementById('fileName').textContent = file.name;
  document.getElementById('fileSize').textContent = formatFileSize(file.size);
  fileInfo.style.display = 'block';
  uploadBtn.style.display = 'block';
}

// Upload button
uploadBtn.addEventListener('click', uploadVideo);

function uploadVideo() {
  if (!selectedFile) return;

  const formData = new FormData();
  formData.append('video', selectedFile);

  uploadBtn.style.display = 'none';
  fileInfo.style.display = 'none';
  uploadProgress.style.display = 'block';
  progressBar.style.width = '0%';
  uploadStatus.style.color = '#667eea';

  const xhr = new XMLHttpRequest();

  xhr.upload.addEventListener('progress', (e) => {
    if (e.lengthComputable) {
      const percentComplete = (e.loaded / e.total) * 100;
      progressBar.style.width = percentComplete + '%';
      uploadStatus.textContent = `Uploading: ${Math.round(percentComplete)}%`;
    }
  });

  xhr.addEventListener('load', () => {
    if (xhr.status === 200) {
      const response = JSON.parse(xhr.responseText);
      uploadStatus.textContent = 'Upload successful! ✓';
      progressBar.style.width = '100%';
      
      setTimeout(() => {
        uploadProgress.style.display = 'none';
        videoInput.value = '';
        selectedFile = null;
        loadVideos();
      }, 1500);
    } else {
      const error = JSON.parse(xhr.responseText);
      uploadStatus.textContent = `Error: ${error.error}`;
      uploadStatus.style.color = '#f56565';
    }
  });

  xhr.addEventListener('error', () => {
    uploadStatus.textContent = 'Upload failed. Please try again.';
    uploadStatus.style.color = '#f56565';
  });

  xhr.open('POST', '/api/upload');
  xhr.send(formData);
}

// Load videos list
function loadVideos() {
  fetch('/api/videos')
    .then(response => response.json())
    .then(videos => {
      if (videos.length === 0) {
        videosList.innerHTML = '<p class="empty-message">No videos uploaded yet. Upload your first video!</p>';
        return;
      }

      videosList.innerHTML = videos.map(video => `
        <div class="video-card">
          <div class="video-thumbnail" id="thumb-${video.id}" style="cursor: pointer; position: relative;" onclick="playVideo('${video.id}', '${video.name}', '${video.url}', ${video.size})">
            <div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: white; font-size: 3em; background: linear-gradient(135deg, #667eea, #764ba2);">📹</div>
            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); background: rgba(0,0,0,0.6); width: 50px; height: 50px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 24px; cursor: pointer;">▶</div>
          </div>
          <div class="video-info">
            <div class="video-title" title="${video.name}" style="cursor: pointer;" onclick="playVideo('${video.id}', '${video.name}', '${video.url}', ${video.size})">${video.name}</div>
            <div class="video-size">📦 ${formatFileSize(video.size)}</div>
            <div class="video-actions">
              <button onclick="playVideo('${video.id}', '${video.name}', '${video.url}', ${video.size})" class="btn btn-secondary" style="flex: 2;">▶ Play</button>
              <a href="${video.url}" download class="btn btn-secondary">⬇ Download</a>
              <button onclick="deleteVideo('${video.id}')" class="btn btn-danger">🗑 Delete</button>
            </div>
          </div>
        </div>
      `).join('');

      // Generate thumbnails for all videos
      videos.forEach(video => {
        generateThumbnail(video.url, `thumb-${video.id}`);
      });
    })
    .catch(err => {
      videosList.innerHTML = '<p class="empty-message">Error loading videos</p>';
      console.error('Error:', err);
    });
}

function deleteVideo(videoId) {
  if (confirm('Are you sure you want to delete this video?')) {
    fetch(`/api/videos/${videoId}`, {
      method: 'DELETE'
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        loadVideos();
      } else {
        alert('Error deleting video: ' + data.error);
      }
    })
    .catch(err => {
      alert('Error deleting video');
      console.error('Error:', err);
    });
  }
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

// Video player modal functionality
const videoModal = document.getElementById('videoModal');
const videoPlayer = document.getElementById('videoPlayer');
const closeModal = document.querySelector('.close-modal');
const modalVideoTitle = document.getElementById('modalVideoTitle');
const downloadLink = document.getElementById('downloadLink');

function playVideo(videoId, videoName, videoUrl, videoSize) {
  const sizeFormatted = formatFileSize(videoSize);
  const timestamp = new Date(parseInt(videoId.substring(0, videoId.indexOf('-')))).toLocaleString();
  
  modalVideoTitle.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 8px;">
      <div style="word-break: break-word; font-size: 1.2em;">${videoName}</div>
      <div style="font-size: 0.85em; color: #999; font-weight: 400; display: flex; gap: 20px;">
        <span>📦 Size: ${sizeFormatted}</span>
        <span>📅 Uploaded: ${timestamp}</span>
      </div>
    </div>
  `;
  videoPlayer.src = videoUrl;
  downloadLink.href = videoUrl;
  downloadLink.download = videoName;
  videoModal.style.display = 'flex';
  videoPlayer.focus();
}

closeModal.addEventListener('click', () => {
  videoModal.style.display = 'none';
  videoPlayer.pause();
  videoPlayer.src = '';
});

videoModal.addEventListener('click', (e) => {
  if (e.target === videoModal) {
    videoModal.style.display = 'none';
    videoPlayer.pause();
    videoPlayer.src = '';
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && videoModal.style.display === 'flex') {
    videoModal.style.display = 'none';
    videoPlayer.pause();
    videoPlayer.src = '';
  }
});

// Generate video thumbnail from first frame
function generateThumbnail(videoUrl, elementId) {
  const video = document.createElement('video');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  video.addEventListener('loadeddata', () => {
    video.currentTime = 1; // Seek to 1 second to avoid black frames
  }, { once: true });

  video.addEventListener('seeked', () => {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    
    const thumbnailUrl = canvas.toDataURL('image/jpeg', 0.7);
    const thumbnailElement = document.getElementById(elementId);
    
    if (thumbnailElement) {
      thumbnailElement.style.backgroundImage = `url('${thumbnailUrl}')`;
      thumbnailElement.style.backgroundSize = 'cover';
      thumbnailElement.style.backgroundPosition = 'center';
      
      // Clear the emoji and play button, add overlay
      thumbnailElement.innerHTML = `
        <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); background: rgba(0,0,0,0.6); width: 50px; height: 50px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 24px; cursor: pointer;">▶</div>
      `;
    }
  }, { once: true });

  video.crossOrigin = 'anonymous';
  video.src = videoUrl;
}

// Load videos on page load
document.addEventListener('DOMContentLoaded', loadVideos);

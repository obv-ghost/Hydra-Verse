const intro = document.getElementById('intro');
const video = intro.querySelector('video');
const hideIntro = () => intro.classList.add('hide');

video.onended = video.onerror = intro.onclick = hideIntro;
video.play().catch(hideIntro);   // autoplay blocked
setTimeout(hideIntro, 8000);     // backup if the video stalls

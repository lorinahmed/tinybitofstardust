const slider = document.querySelector("#orbit-eccentricity");
const value = document.querySelector("#orbit-value");
const canvas = document.querySelector("#orbit-diagram");
const ctx = canvas.getContext("2d");

function drawOrbit() {
  const e = slider.valueAsNumber;
  const major = 94 / (1 - e * e);
  const minor = major * Math.sqrt(1 - e * e);
  const focusX = 370;
  const y = canvas.height / 2;
  value.textContent = e.toFixed(2);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.beginPath();
  ctx.ellipse(focusX - major * e, y, major, minor, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "#a9c6eb";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(focusX, y, 9, 0, Math.PI * 2);
  ctx.fillStyle = "#e8b882";
  ctx.fill();
}

slider.addEventListener("input", drawOrbit);
drawOrbit();

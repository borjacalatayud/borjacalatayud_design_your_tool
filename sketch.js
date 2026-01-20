window.addEventListener("DOMContentLoaded", async () => {
  // Esperar a que las fuentes se carguen
  await document.fonts.ready;

  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");

  const canvasWidthSlider = document.getElementById("canvasWidth");
  const canvasHeigthSlider = document.getElementById("canvasHeigth");
  const textInput = document.getElementById("textInput");
  const textSizeSlider = document.getElementById("textSizeSlider");
  const addTextBtn = document.getElementById("addTextBtn");
  const textColorPicker = document.getElementById("textColorPicker");
  const shapeColorPicker = document.getElementById("colorPicker");
  const shapeSizeSlider = document.getElementById("sizeSlider");

  const exportBtn = document.getElementById("exportBtn");
  const exportBtnJPG = document.getElementById("exportBtnJPG");

  let isDrawing = false;
  let isEarising = false;

  let currentShape = "rect";
  let currentText = "", currentTextSize = 24, currentTextColor = "#ffffff";
  let placingText = false;

  let shapes = [], texts = [];
  let selected = null, dragging = false;
  let offsetX = 0, offsetY = 0;

  // Botones de formas
  document.querySelectorAll(".shape-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      currentShape = btn.dataset.shape;
      document.querySelectorAll(".shape-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  // Eventos Inputs
  canvasWidthSlider.oninput = e => resizeCanvas(e.target.value, canvas.height);
  canvasHeigthSlider.oninput = e => resizeCanvas(canvas.width, e.target.value);

  textInput.oninput = e => currentText = e.target.value;
  textSizeSlider.oninput = e => currentTextSize = Number(e.target.value);
  textColorPicker.oninput = e => currentTextColor = e.target.value;

  addTextBtn.onclick = () => {
    if (!currentText.trim()) {
      alert("Escribe un texto primero");
      return;
    }
    placingText = true;
  };

  canvas.oncontextmenu = e => e.preventDefault();

  canvas.onmousedown = e => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (e.button === 2) {
      isEarising = true;
      return;
    }

    const hitText = getTextAtPosition(mx, my);
    if (hitText) {
      selected = hitText;
      dragging = true;
      offsetX = mx - hitText.x;
      offsetY = my - hitText.y;
      return;
    }

    isDrawing = true;
    paint(mx, my);
  };

  canvas.onmousemove = e => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (isDrawing) paint(mx, my);
    else if (isEarising) earease(mx, my);
    else if (dragging && selected) {
      selected.x = mx - offsetX;
      selected.y = my - offsetY;
      drawAll();
    }
  };

  window.onmouseup = () => {
    isDrawing = false;
    isEarising = false;
    dragging = false;
    selected = null;
  };

  exportBtn.onclick = () => {
    const link = document.createElement("a");
    link.download = "poster.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  exportBtnJPG.onclick = () => {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    const link = document.createElement("a");
    link.download = "poster.jpg";
    link.href = canvas.toDataURL("image/jpeg", 1.0);
    link.click();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.putImageData(imageData, 0, 0);
  };

  function drawAll() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    shapes.forEach(s => {
      ctx.fillStyle = s.color;
      const size = s.size;
      if (s.type === "rect") ctx.fillRect(s.x - size/2, s.y - size/2, size, size);
      if (s.type === "circle") {
        ctx.beginPath(); ctx.arc(s.x, s.y, size/2, 0, Math.PI * 2); ctx.fill();
      }
      if (s.type === "triangle") {
        ctx.beginPath(); ctx.moveTo(s.x, s.y - size/2);
        ctx.lineTo(s.x - size/2, s.y + size/2); ctx.lineTo(s.x + size/2, s.y + size/2);
        ctx.closePath(); ctx.fill();
      }
    });

    texts.forEach(t => {
      ctx.fillStyle = t.color;
      // Aquí el canvas usa la fuente personalizada
      ctx.font = `${t.size}px AdobeClean`; 
      ctx.textBaseline = "top";
      ctx.fillText(t.text, t.x, t.y);
    });
  }

  function paint(mx, my) {
    if (placingText) {
      texts.push({ text: currentText, x: mx, y: my, size: currentTextSize, color: currentTextColor });
      placingText = false;
      drawAll();
      return;
    }
    shapes.push({ type: currentShape, x: mx, y: my, size: Number(shapeSizeSlider.value), color: shapeColorPicker.value });
    drawAll();
  }

  function earease(mx, my) {
    shapes = shapes.filter(s => {
      const half = s.size / 2;
      if (s.type === "circle") return Math.hypot(mx - s.x, my - s.y) > half;
      return !(mx >= s.x - half && mx <= s.x + half && my >= s.y - half && my <= s.y + half);
    });
    texts = texts.filter(t => {
      ctx.font = `${t.size}px AdobeClean`;
      const w = ctx.measureText(t.text).width;
      return !(mx >= t.x && mx <= t.x + w && my >= t.y && my <= t.y + t.size);
    });
    drawAll();
  }

  function getTextAtPosition(mx, my) {
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      ctx.font = `${t.size}px AdobeClean`;
      const w = ctx.measureText(t.text).width;
      if (mx >= t.x && mx <= t.x + w && my >= t.y && my <= t.y + t.size) return t;
    }
    return null;
  }

  function resizeCanvas(w, h) {
    const temp = document.createElement("canvas");
    temp.width = canvas.width; temp.height = canvas.height;
    temp.getContext("2d").drawImage(canvas, 0, 0);
    canvas.width = w; canvas.height = h;
    ctx.drawImage(temp, 0, 0);
  }
});
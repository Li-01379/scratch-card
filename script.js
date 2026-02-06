const prizes = [
    "🎉 中 100 元",
    "😢 沒中獎",
    "🎁 再來一次",
    "💰 中 500 元"
];

// 1) 先隨機選一個獎項
const prize = prizes[Math.floor(Math.random() * prizes.length)];

// 2) 把獎項文字 + canvas 動態放進 HTML
const resultDiv = document.getElementById("result");
resultDiv.innerHTML = `
  <div>${prize}</div>
  <canvas id="scratch" width="300" height="200"></canvas>
`;

// 3) 現在 canvas 才存在，才能抓到它
const canvas = document.getElementById("scratch");
const ctx = canvas.getContext("2d");

// 4) 填滿灰色刮刮膜
ctx.fillStyle = "#999";
ctx.fillRect(0, 0, canvas.width, canvas.height);

// 5) 設定刮除模式
ctx.globalCompositeOperation = "destination-out";

let isDrawing = false;

// 滑鼠事件
canvas.addEventListener("mousedown", () => isDrawing = true);
canvas.addEventListener("mouseup", () => isDrawing = false);
canvas.addEventListener("mouseleave", () => isDrawing = false);

canvas.addEventListener("mousemove", (e) => {
    if (!isDrawing) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fill();
});

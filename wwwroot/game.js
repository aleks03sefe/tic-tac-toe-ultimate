const canvas = document.getElementById("bg");
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    console.log(canvas.width, canvas.height);
}

window.addEventListener("resize", resize);
resize();
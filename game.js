
const button = document.getElementById("startBtn");
const boot = document.getElementById("boot");
const hud = document.getElementById("hud");

console.log("DEADZONE JS LOADED");

button.addEventListener("click", () => {
  boot.style.display = "none";
  hud.classList.remove("hidden");
  alert("DEPLOY WORKS!");
});

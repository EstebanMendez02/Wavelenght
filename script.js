// Versión con rueda tipo Wavelength + mini dial en la pista

const leftLabelInput = document.getElementById("leftLabel");
const rightLabelInput = document.getElementById("rightLabel");
const leftLabelDisplay = document.getElementById("leftLabelDisplay");
const rightLabelDisplay = document.getElementById("rightLabelDisplay");

const newRoundBtn = document.getElementById("newRoundBtn");
const toggleSecretBtn = document.getElementById("toggleSecretBtn");
const secretValueSpan = document.getElementById("secretValue");

const guessRange = document.getElementById("guessRange");
const guessValueSpan = document.getElementById("guessValue");

const dial = document.getElementById("dial");
const dialCenterValue = document.getElementById("dialCenterValue");

const guessMarker = document.getElementById("guessMarker");
const actualMarker = document.getElementById("actualMarker");

const lockGuessBtn = document.getElementById("lockGuessBtn");

const resultText = document.getElementById("resultText");
const detailText = document.getElementById("detailText");
const scoreText = document.getElementById("scoreText");

// Mini dial para la pista
const secretGraphic = document.getElementById("secretGraphic");
const secretMiniMarker = document.getElementById("secretMiniMarker");

let secretPosition = null;   // 0-100
let roundActive = false;
let totalScore = 0;
let roundsPlayed = 0;

let isDraggingDial = false;

// Ángulo mínimo y máximo de la aguja (medio círculo superior)
const minAngle = -90;   // valor 0
const maxAngle = 90;    // valor 100

function valueToAngle(value) {
  return minAngle + (value / 100) * (maxAngle - minAngle);
}

function angleToValue(angle) {
  const clamped = Math.max(minAngle, Math.min(maxAngle, angle));
  const ratio = (clamped - minAngle) / (maxAngle - minAngle);
  return Math.round(ratio * 100);
}

// Coloca una aguja según el valor 0-100
function setMarkerPosition(marker, value) {
  const angle = valueToAngle(value);
  marker.style.transform = `translate(-50%, 0) rotate(${angle}deg)`;
}

function resetResultBox() {
  resultText.textContent = "Ronda en curso. Confirmen su respuesta para ver el resultado.";
  detailText.textContent = "";
  scoreText.textContent = "";
}

// Actualiza textos de etiquetas
function updateLabels() {
  leftLabelDisplay.textContent = leftLabelInput.value || "Izquierda";
  rightLabelDisplay.textContent = rightLabelInput.value || "Derecha";
}

leftLabelInput.addEventListener("input", updateLabels);
rightLabelInput.addEventListener("input", updateLabels);

// --------- NUEVA RONDA ---------

newRoundBtn.addEventListener("click", () => {
  // Genera posición secreta de 0 a 100
  secretPosition = Math.floor(Math.random() * 101);

  secretValueSpan.textContent = secretPosition;
  secretValueSpan.classList.add("hidden");
  toggleSecretBtn.textContent = "Mostrar";

  // Actualiza la gráfica de pista
  if (secretMiniMarker) {
    setMarkerPosition(secretMiniMarker, secretPosition);
  }
  if (secretGraphic) {
    secretGraphic.classList.add("obscured");
  }

  roundActive = true;

  // Reset guess al centro
  const startValue = 50;
  guessRange.value = startValue;
  guessValueSpan.textContent = String(startValue);
  dialCenterValue.textContent = String(startValue);
  setMarkerPosition(guessMarker, startValue);

  // Oculta el marcador real en el dial principal
  actualMarker.classList.add("hidden");

  resetResultBox();
});

// Mostrar / ocultar posición secreta (número + mini gráfica)
toggleSecretBtn.addEventListener("click", () => {
  if (secretPosition === null) return;

  const isHidden = secretValueSpan.classList.contains("hidden");

  if (isHidden) {
    // Mostrar número y gráfica nítida
    secretValueSpan.classList.remove("hidden");
    toggleSecretBtn.textContent = "Ocultar";
    if (secretGraphic) {
      secretGraphic.classList.remove("obscured");
    }
  } else {
    // Ocultar número y difuminar gráfica
    secretValueSpan.classList.add("hidden");
    toggleSecretBtn.textContent = "Mostrar";
    if (secretGraphic) {
      secretGraphic.classList.add("obscured");
    }
  }
});

// --------- DIAL INTERACTIVO (control en eje X) ---------

function updateDialFromPointer(event) {
  const rect = dial.getBoundingClientRect();

  // Posición X relativa dentro del dial (0 = borde izquierdo, 1 = borde derecho)
  const x = event.clientX - rect.left;
  const ratio = x / rect.width;
  const clampedRatio = Math.max(0, Math.min(1, ratio));

  const value = Math.round(clampedRatio * 100);

  guessRange.value = value;
  guessValueSpan.textContent = String(value);
  dialCenterValue.textContent = String(value);
  setMarkerPosition(guessMarker, value);
}

dial.addEventListener("pointerdown", (e) => {
  e.preventDefault(); // evita selección de texto / gestos raros
  isDraggingDial = true;
  dial.setPointerCapture(e.pointerId);
  updateDialFromPointer(e);
});

dial.addEventListener("pointermove", (e) => {
  if (!isDraggingDial) return;
  updateDialFromPointer(e);
});

function stopDialDrag(e) {
  if (!isDraggingDial) return;
  isDraggingDial = false;
  try {
    dial.releasePointerCapture(e.pointerId);
  } catch (_) {
    // ignorar
  }
}

dial.addEventListener("pointerup", stopDialDrag);
dial.addEventListener("pointercancel", stopDialDrag);

// Mantener la lógica también si el slider oculto cambia (teclado, etc)
guessRange.addEventListener("input", () => {
  const value = Number(guessRange.value);
  guessValueSpan.textContent = value.toString();
  dialCenterValue.textContent = value.toString();
  setMarkerPosition(guessMarker, value);
});

// --------- CONFIRMAR RESPUESTA ---------

lockGuessBtn.addEventListener("click", () => {
  if (!roundActive || secretPosition === null) {
    resultText.textContent = "Primero inicia una nueva ronda.";
    detailText.textContent = "";
    scoreText.textContent = "";
    return;
  }

  const guess = Number(guessRange.value);
  const diff = Math.abs(secretPosition - guess);

  // Mostrar marcador real en el dial principal
  setMarkerPosition(actualMarker, secretPosition);
  actualMarker.classList.remove("hidden");

  resultText.textContent = `La posición secreta era ${secretPosition}, ustedes eligieron ${guess}.`;

  let comment;
  if (diff === 0) {
    comment = "Perfecto. Dejen de espiarse la pantalla.";
  } else if (diff <= 5) {
    comment = "Demasiado cerca. Claramente se conocen demasiado.";
  } else if (diff <= 15) {
    comment = "Bastante bien. Con eso se puede vivir.";
  } else if (diff <= 30) {
    comment = "Meh, entendieron la vibra pero sin precisión.";
  } else {
    comment = "Nada que ver. Cambien de psíquico o de amigos.";
  }

  detailText.textContent = `Diferencia: ${diff} puntos. ${comment}`;

  const roundScore = Math.max(0, 10 - Math.floor(diff / 10));
  totalScore += roundScore;
  roundsPlayed += 1;

  scoreText.textContent = `Puntos de esta ronda: ${roundScore} · Total: ${totalScore} en ${roundsPlayed} ronda(s).`;

  roundActive = false;
});

// --------- ESTADO INICIAL ---------

updateLabels();
const initialValue = Number(guessRange.value);
setMarkerPosition(guessMarker, initialValue);
dialCenterValue.textContent = String(initialValue);

// Mini dial de pista centrado al inicio
if (secretMiniMarker) {
  setMarkerPosition(secretMiniMarker, 50);
}

const tablero = document.getElementById("tablero");
const mensaje = document.getElementById("mensaje");
const intentosInfo = document.getElementById("intentosInfo");

const sonidoVoltear = new Audio("../../assets/voltear.mp3");
sonidoVoltear.volume = 0.4; // Ajusta el volumen si es necesario
const sonidoAcierto = new Audio("../../assets/acertado.mp3");
const sonidoGanado = new Audio("../../assets/ganado.mp3");
const sonidoIntentoFallido = new Audio("../../assets/intento.mp3");
sonidoIntentoFallido.volume = 1; // Ajusta el volumen si es necesario
const sonidoPerdido = new Audio("../../assets/perdio.mp3");

document.addEventListener("DOMContentLoaded", () => {
    if (!localStorage.getItem("alertaInicioMostrada")) {
        Swal.fire({
            title: "Bienvenido",
            text: "Suba el volumen para una mejor experiencia",
            icon: "info",
            confirmButtonText: "Aceptar",
        }).then(() => {
            localStorage.setItem("alertaInicioMostrada", "true");
        });
    }
});

// Imágenes de las cartas
const imagenes = [
    "🍎",
    "🍌",
    "🍇",
    "🍓",
    "🍎",
    "🍌",
    "🍇",
    "🍓",
    "🧨",
    "🧨",
    "🎃",
    "🎃",
    "🎨",
    "🎨",
    "🎄",
    "🎄",
];

// Mezclar cartas
imagenes.sort(() => 0.5 - Math.random());

let primeraCarta = null;
let segundaCarta = null;
let paresEncontrados = 0;

let tiempoPorIntento = 60; // 1 minutos por intento (en segundos)
let tiempoRestante = tiempoPorIntento;
let temporizadorIntento = null;

let intentosRestantes = 3; // por ejemplo 3 vidas o intentos con tiempo

function iniciarIntento() {
    detenerTiempo(); // Detiene cualquier contador anterior
    tiempoRestante = tiempoPorIntento;

    temporizadorIntento = setInterval(() => {
        tiempoRestante--;
        const minutos = Math.floor(tiempoRestante / 60);
        const segundos = tiempoRestante % 60;
        mensaje.textContent = `Tiempo restante: ${minutos} : ${segundos
            .toString()
            .padStart(2, "0")}`;

        if (tiempoRestante <= 0) {
            perderIntento();
        }
    }, 1000);
}

function detenerTiempo() {
    if (temporizadorIntento) {
        clearInterval(temporizadorIntento);
        temporizadorIntento = null;
    }
}

function perderIntento() {
    detenerTiempo();
    intentosRestantes--;

    actualizarIntentos();

    if (intentosRestantes > 0) {
        Swal.fire({
            icon: "warning",
            title: "⏰ ¡Tiempo agotado!",
            text: `Perdiste un intento. Te quedan ${intentosRestantes}.`,
            confirmButtonText: "Reintentar",
            didOpen: () => {
                setTimeout(() => {
                    //Reproducir sonido al ganar el juego
                    sonidoIntentoFallido.currentTime = 0;
                    sonidoIntentoFallido.play();
                }, 0);
            },
        }).then(() => {
            reiniciarIntento();
        });
    } else {
        Swal.fire({
            icon: "error",
            title: "💀 ¡Fin del juego!",
            text: "Se acabaron todos tus intentos.",
            confirmButtonText: "Reiniciar",
            didOpen: () => {
                setTimeout(() => {
                    //Reproducir sonido al ganar el juego
                    sonidoPerdido.currentTime = 0;
                    sonidoPerdido.play();
                }, 100);
            },
        }).then(() => {
            window.location.reload();
        });
    }
}

function reiniciarIntento() {
    paresEncontrados = 0;
    primeraCarta = null;
    segundaCarta = null;

    // Mezclar de nuevo las cartas
    imagenes.sort(() => 0.5 - Math.random());
    tablero.innerHTML = "";

    imagenes.forEach((imagen) => {
        const carta = crearCarta(imagen);
        tablero.appendChild(carta);
    });

    localStorage.removeItem("alertaInicioMostrada");

    // Reanudar el nuevo intento con tiempo
    iniciarIntento();
}

function crearCarta(imagen) {
    const carta = document.createElement("div");
    carta.classList.add("carta");

    // BLOQUEO DE SELECCIÓN / ARRASTE
    carta.style.userSelect = "none";
    carta.setAttribute("draggable", "false");
    carta.addEventListener("dragstart", (e) => e.preventDefault());
    carta.addEventListener("mousedown", (e) => e.preventDefault());

    const cartaInner = document.createElement("div");
    cartaInner.classList.add("carta-inner");

    const frente = document.createElement("div");
    frente.classList.add("frente");
    frente.textContent = imagen;

    const atras = document.createElement("div");
    atras.classList.add("atras");

    cartaInner.appendChild(frente);
    cartaInner.appendChild(atras);
    carta.appendChild(cartaInner);

    carta.addEventListener("click", () => voltearCarta(carta, imagen));

    return carta;
}

function voltearCarta(carta, imagen) {
    if (
        carta.classList.contains("volteada") ||
        carta.classList.contains("deshabilitada")
    ) {
        return;
    }

    // 🔹 Ocultar el mensaje inicial con animación
    gsap.to("#mensajeInicio", {
        opacity: 0,
        scale: 0.8,
        duration: 0.8,
        ease: "power2.in",
        onComplete: () => {
            document.getElementById("mensajeInicio").style.display = "none";
        },
    });

    //Reproducir sonido al volterar una carta
    sonidoVoltear.currentTime = 0;
    sonidoVoltear.play();

    if (!temporizadorIntento) {
        iniciarIntento();
    }

    carta.classList.add("volteada");

    if (!primeraCarta) {
        primeraCarta = { carta, imagen };
    } else if (!segundaCarta) {
        segundaCarta = { carta, imagen };
        verificarIntentos();

        if (primeraCarta.imagen === segundaCarta.imagen) {
            //Reproducir sonido al encontrar un par
            sonidoAcierto.currentTime = 0;
            sonidoAcierto.play();

            // mensaje.textContent = "✅ ¡Par encontrado!";
            primeraCarta.carta.classList.add("deshabilitada");
            segundaCarta.carta.classList.add("deshabilitada");

            // ✨ Animación combinada: rebote + brillo + giro suave
            const cartas = [primeraCarta.carta, segundaCarta.carta];

            gsap.timeline()
                .to(cartas, {
                    scale: 1.15,
                    rotation: 5,
                    duration: 0.25,
                    ease: "back.out(3)",
                })
                .to(cartas, {
                    scale: 1,
                    rotation: 0,
                    duration: 0.25,
                    ease: "power2.inOut",
                })
                .to(cartas, {
                    duration: 0.3,
                    repeat: 1,
                    yoyo: true,
                    ease: "power1.inOut",
                });

            primeraCarta = null;
            segundaCarta = null;
            paresEncontrados++;

            if (paresEncontrados === imagenes.length / 2) {
                detenerTiempo();
                const tiempoTranscurrido = tiempoPorIntento - tiempoRestante;

                const minutos = Math.floor(tiempoTranscurrido / 60);
                const segundos = tiempoTranscurrido % 60;
                const formatoTiempo = `${minutos}:${segundos
                    .toString()
                    .padStart(2, "0")}`;

                Swal.fire({
                    icon: "success",
                    title: "🎉 ¡Felicidades!",
                    text: `Pares encontrados en ${formatoTiempo}`,
                    confirmButtonText: "Finalizar",
                    didOpen: () => {
                        setTimeout(() => {
                            //Reproducir sonido al ganar el juego
                            sonidoGanado.currentTime = 0;
                            sonidoGanado.play();
                        }, 500);
                    },
                }).then(() => {
                    window.location.reload();
                });
            }
        }
    } else {
        // Aquí es donde controlamos la tercera carta
        if (primeraCarta.imagen !== segundaCarta.imagen) {
            primeraCarta.carta.classList.remove("volteada");
            segundaCarta.carta.classList.remove("volteada");
        }
        // Nueva primera carta
        primeraCarta = { carta, imagen };
        segundaCarta = null;
    }
}

function verificarIntentos() {
    // Si ya no hay intentos restantes, mostrar alerta y reiniciar
    if (intentosRestantes <= 0 && paresEncontrados < imagenes.length / 2) {
        detenerTiempo(); // Detiene el contador del intento actual

        // 🔹 Deshabilitar todas las cartas
        document.querySelectorAll(".carta").forEach((carta) => {
            carta.classList.add("deshabilitada");
        });

        Swal.fire({
            icon: "error",
            title: "¡Se acabaron todos los intentos!",
            confirmButtonText: "Reiniciar",
        }).then(() => {
            window.location.reload();
        });
    }
}

function actualizarIntentos() {
    intentosInfo.textContent = `Intentos restantes: ${intentosRestantes}`;
}

// Crear tablero
imagenes.forEach((imagen) => {
    const carta = crearCarta(imagen);
    carta.classList.add("inicial");
    tablero.appendChild(carta);
});

// 🔹 Mostrar tiempo inicial (0:00)
mensaje.textContent = "Tiempo restante: 1 : 00";

// Animación de entrada con GSAP
gsap.to(".carta.inicial", {
    opacity: 1,
    scale: 1,
    duration: 0.7,
    stagger: 0.1,
    ease: "back.out(1.8)",
    onComplete: () => {
        document.querySelectorAll(".carta.inicial").forEach((c) => {
            c.classList.remove("inicial"); // limpiar la clase inicial
        });
    },
});

gsap.from("#mensaje, #intentosInfo, .descript", {
    opacity: 0,
    duration: 0.8,
    ease: "power2.out",
    stagger: 0.3,
});

// Animación de aparición al cargar
gsap.fromTo(
    "#mensajeInicio",
    { opacity: 0, scale: 0 },
    { opacity: 1, scale: 1, duration: 0.9, ease: "power2.out" },
);

actualizarIntentos();

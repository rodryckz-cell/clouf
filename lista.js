// IMPORTAR FUNCIONES NECESARIAS DE FIREBASE (Módulos CDN para el navegador)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
    getDatabase, 
    ref, 
    set, 
    get, 
    child 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// ==========================================
// CONFIGURACIÓN DE TU PROYECTO FIREBASE
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyDNBV5CXcK862x-8aCwzCJIaBU-OJ6wKIo",
  authDomain: "mi-lista-de-tareas-b83c5.firebaseapp.com",
  databaseURL: "https://mi-lista-de-tareas-b83c5-default-rtdb.firebaseio.com",
  projectId: "mi-lista-de-tareas-b83c5",
  storageBucket: "mi-lista-de-tareas-b83c5.firebasestorage.app",
  messagingSenderId: "888997846478",
  appId: "1:888997846478:web:60643163cf1e6f0e6f5f9f",
  measurementId: "G-BVGTXMLN4L"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

// ==========================================
// SELECCIÓN DE ELEMENTOS DEL DOM
// ==========================================
// Elementos de Autenticación
const authContainer = document.getElementById('auth-container');
const authForm = document.getElementById('auth-form');
const authTitle = document.getElementById('auth-title');
const emailInput = document.getElementById('auth-email');
const passwordInput = document.getElementById('auth-password');
const btnAuthSubmit = document.getElementById('btn-auth-submit');
const authSwitchLink = document.getElementById('auth-switch-link');
const authSwitchText = document.getElementById('auth-switch-text');

// Elementos de la App de Tareas
const appContainer = document.getElementById('app-container');
const taskInput = document.getElementById('task-input');
const addButton = document.getElementById('btn-add-task');
const taskList = document.getElementById('task-list');
const btnLogout = document.getElementById('btn-logout');

// Variables de Control
let usuarioActual = null;
let modoRegistro = false; // Alterna entre Login (false) y Registro (true)

// ==========================================
// CONTROL DE SESIÓN (AUTH)
// ==========================================

// Escucha activa del estado del usuario (¿Sesión iniciada o cerrada?)
onAuthStateChanged(auth, (user) => {
    if (user) {
        usuarioActual = user;
        // Mostrar app, ocultar login
        authContainer.style.display = 'none';
        appContainer.style.display = 'block';
        cargarTareasFirebase(user.uid);
    } else {
        usuarioActual = null;
        // Mostrar login, ocultar app
        authContainer.style.display = 'flex';
        appContainer.style.display = 'none';
        taskList.innerHTML = ""; // Limpiar interfaz
    }
});

// Cambiar diseño entre "Iniciar Sesión" y "Registrarse"
authSwitchLink.addEventListener('click', (e) => {
    e.preventDefault();
    modoRegistro = !modoRegistro;
    if (modoRegistro) {
        authTitle.textContent = "Registrarse";
        btnAuthSubmit.textContent = "Crear Cuenta";
        authSwitchText.textContent = "¿Ya tienes cuenta?";
        authSwitchLink.textContent = "Inicia sesión aquí";
    } else {
        authTitle.textContent = "Iniciar Sesión";
        btnAuthSubmit.textContent = "Entrar";
        authSwitchText.textContent = "¿No tienes cuenta?";
        authSwitchLink.textContent = "Regístrate aquí";
    }
});

// Procesar el formulario de Registro o Inicio de Sesión
authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (modoRegistro) {
        // Registro de un nuevo usuario
        createUserWithEmailAndPassword(auth, email, password)
            .then((userCredential) => {
                alert("¡Cuenta creada con éxito!");
                authForm.reset();
            })
            .catch((error) => {
                alert("Error al registrarse: " + traducirError(error.code));
            });
    } else {
        // Inicio de sesión de un usuario existente
        signInWithEmailAndPassword(auth, email, password)
            .then((userCredential) => {
                authForm.reset();
            })
            .catch((error) => {
                alert("Error al iniciar sesión: " + traducirError(error.code));
            });
    }
});

// Cerrar sesión
btnLogout.addEventListener('click', () => {
    signOut(auth).catch((error) => {
        alert("Error al cerrar sesión: " + error.message);
    });
});

// ==========================================
// LÓGICA DE TAREAS (DATABASE)
// ==========================================

function agregarTarea() {
    const textoTarea = taskInput.value.trim();

    if (textoTarea === "") {
        alert("Por favor, escribe una tarea primero.");
        return;
    }

    if (!usuarioActual) return;

    crearElementoTarea(textoTarea);
    guardarTareasFirebase(usuarioActual.uid);

    taskInput.value = "";
    taskInput.focus();
}

function crearElementoTarea(texto) {
    const nuevoElemento = document.createElement('li');

    const spanTexto = document.createElement('span');
    spanTexto.textContent = texto;

    const botonEliminar = document.createElement('button');
    botonEliminar.textContent = 'Eliminar';
    botonEliminar.className = 'btn-delete';

    botonEliminar.addEventListener('click', function() {
        nuevoElemento.remove();
        if (usuarioActual) {
            guardarTareasFirebase(usuarioActual.uid);
        }
    });

    nuevoElemento.appendChild(spanTexto);
    nuevoElemento.appendChild(botonEliminar);
    taskList.appendChild(nuevoElemento);
}

// Guardar lista en la Realtime Database para este usuario específico
function guardarTareasFirebase(uid) {
    const tareas = [];
    document.querySelectorAll('#task-list li span').forEach(span => {
        tareas.push(span.textContent);
    });

    // Guardamos las tareas bajo la ruta: usuarios/ID_DE_USUARIO/tareas
    set(ref(db, 'usuarios/' + uid), {
        tareas: tareas
    }).catch((error) => {
        console.error("Error al guardar en Firebase:", error);
    });
}

// Cargar la lista del usuario logueado
function cargarTareasFirebase(uid) {
    taskList.innerHTML = ""; 
    const dbRef = ref(db);
    
    get(child(dbRef, `usuarios/${uid}/tareas`)).then((snapshot) => {
        if (snapshot.exists()) {
            const tareas = snapshot.val();
            tareas.forEach(tarea => {
                crearElementoTarea(tarea);
            });
        }
    }).catch((error) => {
        console.error("Error al cargar de Firebase:", error);
    });
}

// Eventos de interactividad
addButton.addEventListener('click', agregarTarea);
taskInput.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
        agregarTarea();
    }
});

// Traductor de errores comunes de Firebase
function traducirError(codigo) {
    switch (codigo) {
        case 'auth/invalid-email': return "El correo no es válido.";
        case 'auth/weak-password': return "La contraseña debe tener al menos 6 caracteres.";
        case 'auth/email-already-in-use': return "Este correo ya está registrado.";
        case 'auth/invalid-credential': return "Correo o contraseña incorrectos.";
        default: return "Ocurrió un error inesperado.";
    }
}
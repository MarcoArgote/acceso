const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
let cameraStream;
let screenStream;
let currentAction = 'sesión';
let adminAuthenticated = false;

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.add('hidden'), 3200);
}

function openModal(title, text, action) {
  currentAction = action || 'sesión';
  $('#modal-title').textContent = title;
  $('#modal-text').textContent = text;
  $('#login-fields').classList.add('hidden');
  $('#login-error').classList.add('hidden');
  $('#confirm-modal').textContent = 'Continuar';
  $('#modal').classList.remove('hidden');
}

function closeModal() { $('#modal').classList.add('hidden'); }

function setMode(mode) {
  const isAdmin = mode === 'admin';
  $('#admin-view').classList.toggle('hidden', !isAdmin);
  $('#user-view').classList.toggle('hidden', isAdmin);
  $$('.mode').forEach(button => button.classList.toggle('active', button.dataset.mode === mode));
  $('#page-title').textContent = isAdmin ? 'Panel' : 'Mi asistencia';
}

function openAdminLogin() {
  currentAction = 'admin-login';
  $('#modal-title').textContent = 'Acceso de administrador';
  $('#modal-text').textContent = 'Ingresa tus credenciales para acceder al panel de control.';
  $('#login-fields').classList.remove('hidden');
  $('#login-error').classList.add('hidden');
  $('#admin-user').value = '';
  $('#admin-password').value = '';
  $('#confirm-modal').textContent = 'Ingresar';
  $('#modal').classList.remove('hidden');
  setTimeout(() => $('#admin-user').focus(), 0);
}

async function setCamera(enabled) {
  const preview = $('#camera-preview');
  const placeholder = $('#video-placeholder');
  if (!enabled) {
    if (cameraStream) cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
    preview.srcObject = null;
    preview.classList.add('hidden');
    placeholder.classList.remove('hidden');
    return;
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
    preview.srcObject = cameraStream;
    preview.classList.remove('hidden');
    placeholder.classList.add('hidden');
    showToast('Cámara activada. Puedes desactivarla en cualquier momento.');
  } catch (error) {
    $('#camera-toggle').checked = false;
    showToast('No fue posible acceder a la cámara. Revisa los permisos del navegador.');
  }
}

async function setScreenShare(enabled) {
  if (!enabled) {
    if (screenStream) screenStream.getTracks().forEach(track => track.stop());
    screenStream = null;
    return;
  }
  try {
    screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
    screenStream.getVideoTracks()[0].addEventListener('ended', () => {
      $('#screen-toggle').checked = false;
      screenStream = null;
      showToast('La pantalla dejó de compartirse.');
    });
    showToast('Pantalla compartida. Elige qué ventana deseas mostrar.');
  } catch (error) {
    $('#screen-toggle').checked = false;
  }
}

$$('.mode').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.mode === 'admin' && !adminAuthenticated) openAdminLogin();
  else setMode(button.dataset.mode);
}));
$('#create-session').addEventListener('click', () => openModal('Nueva sesión', 'Crea una invitación segura para que un usuario pueda solicitar asistencia.', 'crear'));
$$('.join-button').forEach(button => button.addEventListener('click', () => openModal('Unirse a la sesión', `Te conectarás con ${button.dataset.person}.`, 'unirse')));
$$('.accept-button').forEach(button => button.addEventListener('click', () => openModal('Aceptar solicitud', 'La persona recibirá una invitación para iniciar una sesión segura.', 'aceptar')));
$('#view-all').addEventListener('click', () => showToast('Mostrando las sesiones activas de hoy.'));
$('#close-modal').addEventListener('click', closeModal);
$('#cancel-modal').addEventListener('click', closeModal);
$('#modal').addEventListener('click', event => { if (event.target.id === 'modal') closeModal(); });
$('#confirm-modal').addEventListener('click', () => {
  if (currentAction === 'admin-login') {
    if ($('#admin-user').value === 'marco' && $('#admin-password').value === '123') {
      adminAuthenticated = true;
      closeModal();
      setMode('admin');
      showToast('Bienvenido al panel de administración.');
    } else {
      $('#login-error').classList.remove('hidden');
      $('#admin-password').value = '';
      $('#admin-password').focus();
    }
    return;
  }
  closeModal();
  showToast(`Solicitud para ${currentAction} enviada correctamente.`);
});
$('#admin-password').addEventListener('keydown', event => { if (event.key === 'Enter') $('#confirm-modal').click(); });
$('#start-help').addEventListener('click', async () => {
  const button = $('#start-help');
  button.disabled = true;
  button.textContent = 'Solicitando permisos…';
  let granted = 0;
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    granted += 2;
  } catch (error) {
    showToast('Cámara o micrófono no autorizados. Puedes permitirlos desde los ajustes del navegador.');
  }
  try {
    screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
    granted += 1;
    screenStream.getVideoTracks()[0].addEventListener('ended', () => showToast('La pantalla dejó de compartirse.'));
  } catch (error) {
    // Compartir pantalla es opcional y el navegador permite cancelar este diálogo.
  }
  button.disabled = false;
  button.innerHTML = 'Acceder <span>→</span>';
  showToast(granted ? `Asistencia iniciada con ${granted} permiso${granted > 1 ? 's' : ''} autorizado${granted > 1 ? 's' : ''}.` : 'No se otorgaron permisos. Puedes intentarlo otra vez.');
});
window.addEventListener('beforeunload', () => { [cameraStream, screenStream].forEach(stream => stream?.getTracks().forEach(track => track.stop())); });

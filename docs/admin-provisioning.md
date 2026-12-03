# Aprovisionar el primer administrador

El claim booleano `admin` del ID token es la fuente de autorización. `users/{uid}.role` es una proyección para el perfil. Las reglas y los servicios de administración se basan en el claim. El cliente puede crear su perfil como `customer` y editar datos de presentación.

La cuenta de runtime `comic-vault-checkout` puede leer usuarios para verificar revocación. El aprovisionamiento y la revocación de claims se ejecutan con una identidad operativa separada. Se requiere aprobación específica para cada UID real.

La cuenta propuesta para v0.5.0 se localizó mediante una lectura de Firebase Auth y del perfil. La promoción exige una nueva lectura con `emailVerified: true` y la confirmación explícita del UID. El registro público del proyecto omite correo y UID.

## Verificación desde Mi cuenta

1. Iniciá sesión con la cuenta existente. En **Mi cuenta**, elegí **Enviar correo de verificación**.
2. Abrí el mensaje de Firebase y completá la verificación en el enlace. Volvé a **Mi cuenta** y elegí **Actualizar verificación** hasta ver **Correo verificado**. Si el mensaje no llega, revisá correo no deseado y usá **Reenviar correo de verificación** después de un minuto.
3. Mientras la función siga local, podés usar el candidato en `http://localhost:5179/account` con las variables web existentes de `comic-vault-ecomerce` y `VITE_FIREBASE_USE_EMULATORS=false`. El entorno emulado sirve para probar el circuito y no verifica cuentas reales.

El envío usa el usuario autenticado de Firebase y su enlace alojado. La interfaz nunca recibe un destinatario arbitrario ni escribe el estado de verificación. Firebase aplica sus propios límites de envío. La pausa de un minuto en el panel evita repeticiones accidentales.

## Preparación

1. Registrá la aprobación del Project Owner, el entorno, el ID exacto del proyecto, el UID y el correo de la cuenta a promover. Ensayá en staging primero. Cualquier ejecución en producción requiere autorización específica.
2. Pedile a la persona que inicie sesión, verifique el correo y complete su perfil. Confirmá UID, email y estado de la cuenta en Firebase Authentication.
3. Abrí una sesión Node.js con Firebase Admin SDK en un entorno administrativo separado del frontend. Usá Application Default Credentials de una identidad autorizada, idealmente de corta duración, con acceso para leer y actualizar usuarios de Auth y el perfil de Firestore. Verificá el proyecto efectivo en la consola y en la configuración de esa identidad. Mantené credenciales fuera de Git, de Vite y de los logs. Confirmá que `FIREBASE_AUTH_EMULATOR_HOST` y `FIRESTORE_EMULATOR_HOST` estén ausentes para staging.
4. Ejecutá los bloques manualmente en la misma sesión. Coordiná una ventana sin otros escritores de claims para ese UID. `setCustomUserClaims` reemplaza el conjunto de claims.

## Verificación de solo lectura

```js
const { applicationDefault, initializeApp } = await import('firebase-admin/app')
const { getAuth } = await import('firebase-admin/auth')
const { FieldValue, getFirestore } = await import('firebase-admin/firestore')

const projectId = 'REPLACE_WITH_APPROVED_PROJECT_ID'
const uid = 'REPLACE_WITH_REVIEWED_UID'
const expectedEmail = 'REPLACE_WITH_VERIFIED_EMAIL'
if ([projectId, uid, expectedEmail].some((value) => value.startsWith('REPLACE_'))) {
  throw new Error('Supply the approved project, UID and email')
}
if (process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST) {
  throw new Error('Unexpected emulator configuration')
}

const app = initializeApp({ projectId, credential: applicationDefault() })
const auth = getAuth(app)
const db = getFirestore(app)
const profile = db.collection('users').doc(uid)
const account = await auth.getUser(uid)
const before = await profile.get()

if (
  account.disabled ||
  !account.emailVerified ||
  account.email !== expectedEmail ||
  !before.exists ||
  before.get('email') !== expectedEmail ||
  !['customer', 'admin'].includes(before.get('role'))
) {
  throw new Error('Account and profile do not match the approved identity')
}
console.log({
  projectId,
  uid,
  role: before.get('role'),
  adminClaim: account.customClaims?.admin === true,
})
```

## Promoción y comprobación

Revisá la salida y solicitá al operador que confirme los valores en su registro de cambios antes de ejecutar estas dos escrituras. Primero se actualiza la proyección, para que una falla intermedia deje intactos los permisos. La precondición detecta cambios de perfil entre la lectura y la escritura.

```js
if (before.get('role') !== 'admin') {
  await profile.update(
    { role: 'admin', updatedAt: FieldValue.serverTimestamp() },
    {
      lastUpdateTime: before.updateTime,
    },
  )
}
const current = await auth.getUser(uid)
if (current.disabled || !current.emailVerified || current.email !== expectedEmail) {
  throw new Error('Account changed during provisioning')
}
if (current.customClaims?.admin !== true) {
  await auth.setCustomUserClaims(uid, { ...current.customClaims, admin: true })
}
const [verifiedAccount, verifiedProfile] = await Promise.all([auth.getUser(uid), profile.get()])
if (verifiedAccount.customClaims?.admin !== true || verifiedProfile.get('role') !== 'admin') {
  throw new Error('Promotion verification failed')
}
```

Pedile a la persona que use **Actualizar permisos** en **Mi cuenta** o que cierre sesión y vuelva a entrar. Eso solicita un token nuevo. Confirmá el claim en el token y verificá en staging que esa sesión pueda leer un producto inactivo y que una cuenta de cliente reciba `permission-denied`. Cuando el panel esté publicado, podrá abrirlo desde **Mi cuenta → Administración** o `/admin`. Registrá el resultado sin copiar tokens ni credenciales.

Si falla el proceso entre escrituras, inspeccioná ambos estados. Para completar la promoción repetí el procedimiento desde la lectura. Para revocarla, verificá otra vez el UID con la identidad de aprovisionamiento, leé los claims, extraé solo `admin` y guardá los restantes con `setCustomUserClaims`. Actualizá el perfil al rol previo con su precondición de revisión y ejecutá `revokeRefreshTokens(uid)` cuando corresponda invalidar la sesión. Verificá Auth y Firestore, y luego comprobá la denegación con una sesión nueva. Las funciones administrativas comprueban la revocación. Los ID tokens ya emitidos pueden conservar el claim hasta expirar ante reglas que solo verifican el claim.

[Custom claims](https://firebase.google.com/docs/auth/admin/custom-claims) · [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup)

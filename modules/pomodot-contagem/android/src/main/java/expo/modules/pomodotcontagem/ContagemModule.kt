package expo.modules.pomodotcontagem

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Mostra a notificação que acompanha o foco com um cronômetro REGRESSIVO desenhado pelo próprio Android:
// o sistema atualiza a contagem sozinho, sem o app rodando e sem serviço em segundo plano.
//
// O canal NÃO é criado aqui: o JS o cria antes pelo expo-notifications (baixa importância, sem som).
// A notificação usa o `tag` dado e o id 0, o mesmo par que o expo-notifications usa (por isso `cancelar` e
// `dismissNotificationAsync` pelo JS também funcionam). Ela some sozinha no fim (`setTimeoutAfter`).
class ContagemModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PomodotContagem")

    // Versão 2: aceita a cor de destaque (o sétimo argumento, opcional: um JS antigo, sem ele, também funciona). O JS usa isto para saber qual chamada fazer.
    Constants("versao" to 2)

    // `fimMs` é o instante do fim em milissegundos de relógio (Date.now()); zero ou menos = sem contagem
    // (usado para "pausado"). Devolve false se não deu para mostrar, e o JS usa o caminho comum.
    Function("mostrar") { tag: String, canalId: String, titulo: String, corpo: String, fimMs: Double, url: String, cor: String? ->
      val contexto = appContext.reactContext ?: return@Function false
      val gerente = NotificationManagerCompat.from(contexto)
      if (!gerente.areNotificationsEnabled()) return@Function false

      // Tocar abre o app na rota do link (pomodot://foco), que o Expo Router já sabe tratar.
      val intencao = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
        setPackage(contexto.packageName)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      }
      val aoTocar = PendingIntent.getActivity(
        contexto,
        0,
        intencao,
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
      )

      val construtor = NotificationCompat.Builder(contexto, canalId)
        .setSmallIcon(iconeDaNotificacao(contexto))
        .setContentTitle(titulo)
        .setContentText(corpo)
        .setContentIntent(aoTocar)
        .setAutoCancel(true)
        .setOnlyAlertOnce(true)

      corDeDestaque(cor)?.let { construtor.setColor(it) }

      if (fimMs > 0) {
        construtor
          .setWhen(fimMs.toLong())
          .setShowWhen(true)
          .setUsesChronometer(true)
          .setChronometerCountDown(true)
          // No fim a notificação some sozinha. Sem isso, com o app aberto em outra tela (o aviso de fim é
          // trocado pelo som e não chega a substituí-la), a contagem passaria do zero e ficaria negativa.
          .setTimeoutAfter(maxOf(1L, fimMs.toLong() - System.currentTimeMillis()))
      } else {
        construtor.setShowWhen(false)
      }

      try {
        gerente.notify(tag, 0, construtor.build())
        true
      } catch (e: SecurityException) {
        false // sem a permissão de notificar
      }
    }
  }

  // "#RRGGBB" vira a cor do círculo do ícone pequeno; vazio ou malformado, fica a cor padrão do sistema.
  private fun corDeDestaque(texto: String?): Int? {
    if (texto.isNullOrEmpty()) return null
    return try {
      android.graphics.Color.parseColor(texto)
    } catch (e: IllegalArgumentException) {
      null
    }
  }

  // O mesmo ícone pequeno que o plugin do expo-notifications configurou no app.json; sem ele, o do app.
  private fun iconeDaNotificacao(contexto: Context): Int {
    try {
      val metaDados = contexto.packageManager
        .getApplicationInfo(contexto.packageName, PackageManager.GET_META_DATA)
        .metaData
      val id = metaDados?.getInt("expo.modules.notifications.default_notification_icon", 0) ?: 0
      if (id != 0) return id
    } catch (e: Exception) {
      // cai para o ícone do app
    }
    return contexto.applicationInfo.icon
  }
}

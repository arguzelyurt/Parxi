import ExpoModulesCore
import GameKit

public class GameCenterModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GameCenter")

    // Oyuncuyu Game Center'a bağlar; gerekiyorsa Apple'ın giriş ekranını gösterir.
    AsyncFunction("authenticate") { (promise: Promise) in
      var settled = false
      GKLocalPlayer.local.authenticateHandler = { [weak self] viewController, _ in
        if let viewController = viewController {
          self?.appContext?.utilities?.currentViewController()?.present(viewController, animated: true)
          return
        }
        if !settled {
          settled = true
          promise.resolve(GKLocalPlayer.local.isAuthenticated)
        }
      }
    }.runOnQueue(.main)

    // { başarım kimliği: yüzde } — 100 olunca başarım açılır
    AsyncFunction("report") { (progress: [String: Double], promise: Promise) in
      guard GKLocalPlayer.local.isAuthenticated else {
        promise.resolve(false)
        return
      }
      let achievements = progress.map { id, percent -> GKAchievement in
        let achievement = GKAchievement(identifier: id)
        achievement.percentComplete = percent
        achievement.showsCompletionBanner = true
        return achievement
      }
      GKAchievement.report(achievements) { error in
        promise.resolve(error == nil)
      }
    }.runOnQueue(.main)

    AsyncFunction("show") { () -> Bool in
      guard GKLocalPlayer.local.isAuthenticated else { return false }
      GKAccessPoint.shared.trigger(state: .achievements) {}
      return true
    }.runOnQueue(.main)
  }
}

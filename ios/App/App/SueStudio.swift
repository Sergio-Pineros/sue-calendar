import AVFoundation
import Capacitor
import EventKit
import EventKitUI
import UIKit

final class SueViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(SueStudio())
    }
}

@objc(SueStudio)
public final class SueStudio: CAPPlugin, CAPBridgedPlugin, EKEventEditViewDelegate {
    public let identifier = "SueStudio"
    public let jsName = "SueStudio"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "playback", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "compose", returnType: CAPPluginReturnPromise)
    ]

    private var editing: CAPPluginCall?

    @objc func playback(_ call: CAPPluginCall) {
        do {
            let audio = AVAudioSession.sharedInstance()
            try audio.setCategory(.playback, mode: .default)
            try audio.setActive(true)
            call.resolve()
        } catch {
            call.reject("Audio session unavailable")
        }
    }

    // The system editor owns the save action. Never fetch existing calendars.
    @objc func compose(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else {
            call.reject("iOS 17 is required to open the editor without reading your calendars.")
            return
        }
        guard let title = call.getString("title"),
              let start = call.getDouble("start"),
              let end = call.getDouble("end"), end > start else {
            call.reject("Invalid date.")
            return
        }
        DispatchQueue.main.async {
            guard self.editing == nil, let presenter = self.bridge?.viewController,
                  presenter.presentedViewController == nil else {
                call.reject("Another editor is already open.")
                return
            }
            let store = EKEventStore()
            let editor = EKEventEditViewController()
            let event = EKEvent(eventStore: store)
            event.title = title
            event.startDate = Date(timeIntervalSince1970: start / 1000)
            event.endDate = Date(timeIntervalSince1970: end / 1000)
            event.isAllDay = call.getBool("allDay") ?? false
            editor.eventStore = store
            editor.event = event
            editor.editViewDelegate = self
            editor.isModalInPresentation = true
            self.editing = call
            presenter.present(editor, animated: true)
        }
    }

    public func eventEditViewController(_ controller: EKEventEditViewController,
                                        didCompleteWith action: EKEventEditViewAction) {
        let call = editing
        editing = nil
        controller.dismiss(animated: true) {
            call?.resolve(["status": action == .saved ? "saved" : "cancelled"])
        }
    }
}

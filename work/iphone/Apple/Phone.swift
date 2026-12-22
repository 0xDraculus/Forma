import Foundation
import SwiftUI
import WebKit

@main
struct FormaPhone: App {
    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(red: 0.035, green: 0.059, blue: 0.090).ignoresSafeArea()
                Planner()
            }
            .preferredColorScheme(.dark)
        }
    }
}

struct Planner: UIViewRepresentable {
    func makeCoordinator() -> LocalContent { LocalContent() }

    func makeUIView(context: Context) -> WKWebView {
        let options = WKWebViewConfiguration()
        options.websiteDataStore = .default()
        options.setURLSchemeHandler(context.coordinator, forURLScheme: "forma")
        options.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "merge")
        let view = WKWebView(frame: .zero, configuration: options)
        view.navigationDelegate = context.coordinator
        view.allowsLinkPreview = false
        view.isOpaque = false
        view.backgroundColor = .clear
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.bounces = false
        view.load(URLRequest(url: LocalContent.start))
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}
    static func dismantleUIView(_ view: WKWebView, coordinator: LocalContent) {
        view.configuration.userContentController.removeScriptMessageHandler(forName: "merge", contentWorld: .page)
        coordinator.session.invalidateAndCancel()
    }
}

final class NoRedirect: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

@MainActor
final class LocalContent: NSObject, WKNavigationDelegate, WKURLSchemeHandler, WKScriptMessageHandlerWithReply {
    static let start = URL(string: "forma://app/index.html")!
    let session: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 9
        config.timeoutIntervalForResource = 10
        config.httpCookieStorage = nil
        config.urlCredentialStorage = nil
        config.urlCache = nil
        config.allowsCellularAccess = false
        config.waitsForConnectivity = false
        return URLSession(configuration: config, delegate: NoRedirect(), delegateQueue: .main)
    }()

    private let files = [
        "index.html": "text/html", "app.js": "application/javascript",
        "phone.js": "application/javascript", "regular.ttf": "font/ttf",
        "bold.ttf": "font/ttf", "manifest.webmanifest": "application/manifest+json",
        "icon180.png": "image/png", "icon192.png": "image/png", "icon512.png": "image/png"
    ]

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url == Self.start ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "app", url.path == "/" + url.lastPathComponent,
              let type = files[url.lastPathComponent],
              let file = Bundle.main.url(forResource: url.lastPathComponent, withExtension: nil, subdirectory: "web"),
              let bytes = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let ext = url.pathExtension
        let encoding = ext == "ttf" || ext == "png" ? nil : "utf-8"
        task.didReceive(URLResponse(url: url, mimeType: type, expectedContentLength: bytes.count, textEncodingName: encoding))
        task.didReceive(bytes)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.load(URLRequest(url: Self.start))
    }

    private func isPrivate(_ ip: String) -> Bool {
        let bytes = ip.split(separator: ".", omittingEmptySubsequences: false).compactMap { UInt8($0) }
        guard bytes.count == 4, bytes.map({ String($0) }).joined(separator: ".") == ip else { return false }
        return bytes[0] == 10 || (bytes[0] == 192 && bytes[1] == 168) ||
          (bytes[0] == 172 && (16...31).contains(bytes[1]))
    }

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.name == "merge", message.frameInfo.isMainFrame,
              message.webView?.url == Self.start,
              let args = message.body as? [String: Any], let ip = args["host"] as? String,
              isPrivate(ip), let port = args["port"] as? Int, (1...65535).contains(port),
              let url = URL(string: "http://\(ip):\(port)/v1/merge"),
              let packet = args["body"] as? String, packet.utf8.count <= 12_582_912,
              let json = try? JSONSerialization.jsonObject(with: Data(packet.utf8)) as? [String:String],
              json.count == 2, json["nonce"]?.count == 48, json["body"] != nil else {
            replyHandler(nil, "Invalid home request.")
            return
        }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = Data(packet.utf8)
        session.dataTask(with: request) { data, response, error in
            DispatchQueue.main.async {
                guard error == nil, let http = response as? HTTPURLResponse,
                      let data = data, data.count <= 12_582_912 else {
                    replyHandler(nil, "Check your Wi-Fi and local network permission.")
                    return
                }
                replyHandler(["status": http.statusCode, "body": String(decoding: data, as: UTF8.self)], nil)
            }
        }.resume()
    }
}

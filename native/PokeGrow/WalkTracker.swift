import CoreLocation
import CoreMotion
import MapKit
import Foundation
import UIKit

// 알 줍기: 휴대폰이 잠겨 있어도 걸은 거리만큼 가방에 알을 넣는다.
// 동네를 옮길 만큼(약 500m) 움직이면 iOS 가 앱을 잠깐 깨워 준다(주요 위치 변경).
// 그때 만보기에서 지난번 이후 걸은 거리를 읽고, 지금 있는 동네 이름과 함께 대기열에 넣는다.
// 게임이 준비되면 PhoneBridge 가 window.pokeRunWalk(km, 동네) 로 넘긴다.
final class WalkTracker: NSObject, CLLocationManagerDelegate {
    static let shared = WalkTracker()

    private let manager = CLLocationManager()
    private let pedometer = CMPedometer()
    private let geocoder = CLGeocoder()
    private let activity = CMMotionActivityManager()
    private let lastKey = "walkLastSync"
    private let runKey = "runLastCheck.v2"
    private var runBusy = false
    private var busy = false

    override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
    }

    func start() {
        guard CMPedometer.isDistanceAvailable(), Perm.asked else { return }   // 2026-11-02: 튜토리얼 끝에 묻기 전엔 걸음·위치를 건드리지 않는다 (Perm)
        if UserDefaults.standard.object(forKey: lastKey) == nil {
            UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: lastKey)
        }
        switch manager.authorizationStatus {
        case .notDetermined: break   // 2026-11-02 경완: 처음 묻는 건 게임(튜토리얼 끝 강박사 설명 뒤)이 loc 'ask' 로
        case .authorizedWhenInUse: manager.requestAlwaysAuthorization(); begin()
        case .authorizedAlways: begin()
        default: sync(place: nil)
        }
    }

    // 앱 화면이 켜져 있는 동안: 오늘 0시부터 걸은 거리를 만보기에서 실시간으로 받아 게임 프로필에 보낸다.
    // 250m 더 걸을 때마다 알 줍기(sync)도 한 번씩 한다.
    // 만보기 실시간 알림(startUpdates)은 몇 분씩 늦게 오기도 해서, 5초마다 오늘 기록을 직접 물어보는 것도 같이 한다.
    private var liveOn = false
    private var liveSynced = -1.0
    private var liveTimer: Timer?
    private var liveBest = 0.0
    private var liveDay = Date.distantPast
    func startLive() {
        guard Perm.asked else { return }
        guard CMPedometer.isDistanceAvailable() else { PhoneBridge.shared.sendPedErr("이 기기는 만보기 거리를 지원하지 않아요"); return }
        switch CMPedometer.authorizationStatus() {
        case .denied: PhoneBridge.shared.sendPedErr("동작 및 피트니스 권한이 꺼져 있어요 (설정 › 개인정보 보호 › 동작 및 피트니스)"); return
        case .restricted: PhoneBridge.shared.sendPedErr("동작 및 피트니스 사용이 제한되어 있어요"); return
        default: break
        }
        guard !liveOn else { pollToday(); return }
        liveOn = true
        liveDay = Calendar.current.startOfDay(for: Date()); liveBest = 0
        let day = liveDay
        pedometer.startUpdates(from: day) { [weak self] data, error in
            if let error { DispatchQueue.main.async { PhoneBridge.shared.sendPedErr("실시간: \(error.localizedDescription)") }; return }
            guard let m = data?.distance?.doubleValue else { return }
            DispatchQueue.main.async { self?.gotToday(km: m / 1000, day: day) }
        }
        pollToday()
        let t = Timer(timeInterval: 5, repeats: true) { [weak self] _ in self?.pollToday() }
        RunLoop.main.add(t, forMode: .common)   // 화면을 스크롤하는 동안에도 돈다
        liveTimer = t
    }
    private func pollToday() {
        let now = Date(), day = Calendar.current.startOfDay(for: now)
        if day != liveDay { liveDay = day; liveBest = 0; liveSynced = -1 }   // 자정이 지나면 새 날
        pedometer.queryPedometerData(from: day, to: now) { [weak self] data, error in
            if let error { DispatchQueue.main.async { PhoneBridge.shared.sendPedErr("조회: \(error.localizedDescription)") }; return }
            guard let m = data?.distance?.doubleValue else { return }
            DispatchQueue.main.async { self?.gotToday(km: m / 1000, day: day) }
        }
    }
    private func gotToday(km: Double, day: Date) {
        guard day == liveDay, km >= liveBest else { return }   // 두 길로 오니 더 큰 값만
        liveBest = km
        PhoneBridge.shared.sendToday(km: km, day: day)
        if liveSynced < 0 { liveSynced = km }
        else if km - liveSynced >= 0.25 { liveSynced = km; refresh() }
    }
    func stopLive() {
        guard liveOn else { return }
        pedometer.stopUpdates(); liveTimer?.invalidate(); liveTimer = nil
        liveOn = false; liveSynced = -1
    }

    // 앱을 열 때마다 한 번 더 확인한다
    func refresh() {
        guard Perm.asked else { return }
        if manager.authorizationStatus == .authorizedAlways || manager.authorizationStatus == .authorizedWhenInUse {
            if tracking, let loc = manager.location { lookAt = nil; place(for: loc) } else { manager.requestLocation() }
        } else {
            sync(place: nil)
        }
    }

    private func begin() {
        if CLLocationManager.significantLocationChangeMonitoringAvailable() {
            manager.startMonitoringSignificantLocationChanges()
        }
        watchMotion()
        manager.requestLocation()
    }

    // MARK: 걷거나 뛰는 동안만 정밀 위치 (2026-10-16 경완: 그동안 주운 알이 모두 같은 장소 이름을 받는 게 싫다)
    // 평소에는 '주요 위치 변경'(약 500m)만 켜 두고, 걷거나 뛰기 시작하면 10m 단위 위치를 켠다.
    // 장소 이름은 알을 줍는 단위(250m)마다 한 번 찾는다 (지도 검색은 자주 부르면 막힌다).
    // 멈추거나 차·자전거를 타면 iOS 가 위치를 잠시 멈추거나(pause) 우리가 끈다.
    private var tracking = false
    private var motionOn = false
    private var lookAt: CLLocation?
    private var lookBusy = false
    private static let lookStep: CLLocationDistance = 250
    private func watchMotion() {
        guard CMMotionActivityManager.isActivityAvailable(), !motionOn else { return }
        motionOn = true
        activity.startActivityUpdates(to: .main) { [weak self] a in
            guard let self, let a else { return }
            if (a.walking || a.running) && a.confidence != .low { self.setTracking(true) }
            else if (a.automotive || a.cycling) && a.confidence != .low { self.setTracking(false) }
        }
    }
    // 주요 위치 변경으로 깨어났을 때: 최근 2분 안에 걷거나 뛰었으면 정밀 위치를 켠다
    private func checkMoving() {
        guard CMMotionActivityManager.isActivityAvailable(), !tracking else { return }
        let now = Date()
        activity.queryActivityStarting(from: now.addingTimeInterval(-120), to: now, to: .main) { [weak self] acts, _ in
            if (acts ?? []).contains(where: { ($0.walking || $0.running) && $0.confidence != .low }) { self?.setTracking(true) }
        }
    }
    private func setTracking(_ on: Bool) {
        guard on != tracking else { return }
        let st = manager.authorizationStatus
        if on && !(st == .authorizedAlways || st == .authorizedWhenInUse) { return }
        tracking = on
        if on {
            manager.allowsBackgroundLocationUpdates = st == .authorizedAlways   // Info.plist UIBackgroundModes: location
            manager.activityType = .fitness
            manager.pausesLocationUpdatesAutomatically = true
            manager.desiredAccuracy = kCLLocationAccuracyNearestTenMeters
            manager.distanceFilter = 10
            lookAt = nil
            manager.startUpdatingLocation()
        } else {
            manager.stopUpdatingLocation()
            manager.allowsBackgroundLocationUpdates = false
            manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
            manager.distanceFilter = kCLDistanceFilterNone
        }
    }
    func locationManagerDidPauseLocationUpdates(_ m: CLLocationManager) { setTracking(false) }

    // v22.58 경완: 이벤트 자리 감시 — 반경에 들어가면 iOS 가 앱을 깨워 준다 (걷지 않아도). 이름 앞에 zone- (최대 10곳, iOS 한도 20)
    func watchZones(_ zs: [(String, CLLocationCoordinate2D, Double)]) {
        guard CLLocationManager.isMonitoringAvailable(for: CLCircularRegion.self) else { return }
        let want = Dictionary(zs.prefix(10).map { ("zone-" + $0.0, $0) }, uniquingKeysWith: { a, _ in a })
        for r in manager.monitoredRegions where r.identifier.hasPrefix("zone-") && want[r.identifier] == nil { manager.stopMonitoring(for: r) }
        let have = Set(manager.monitoredRegions.map(\.identifier))
        for (id, z) in want where !have.contains(id) {
            let r = CLCircularRegion(center: z.1, radius: min(max(z.2, 100), manager.maximumRegionMonitoringDistance), identifier: id)
            r.notifyOnEntry = true; r.notifyOnExit = false
            manager.startMonitoring(for: r)
        }
    }
    func locationManager(_ m: CLLocationManager, didEnterRegion region: CLRegion) {
        guard region.identifier.hasPrefix("zone-"), let c = region as? CLCircularRegion else { return }
        if let l = m.location, -l.timestamp.timeIntervalSinceNow < 120 { ZoneAlert.shared.check(l.coordinate, acc: l.horizontalAccuracy) } else { ZoneAlert.shared.check(c.center) }   // 오래된 위치면 반경 가운데로
    }

    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) {
        if m.authorizationStatus == .authorizedAlways || m.authorizationStatus == .authorizedWhenInUse { begin() }
        let st = locState()
        if st != "ask" { let rs = locReplies; locReplies = []; rs.forEach { $0(st, nil) } }
        PhoneBridge.shared.webView?.evaluateJavaScript("window.pokeLoc && window.pokeLoc('\(st)')")
    }

    // MARK: 위치 권한 (2026-11-02 경완: 튜토리얼 끝 강박사 설명 뒤에 묻고, 허용하지 않으면 게임을 시작할 수 없다)
    // 게임 → loc 'get' 지금 상태 / 'ask' 처음이면 iOS 창을 띄우고 고른 뒤 답 / 'settings' 설정 앱 열기
    private var locReplies: [(Any?, String?) -> Void] = []
    func locState() -> String {
        switch manager.authorizationStatus {
        case .authorizedAlways, .authorizedWhenInUse: return "ok"
        case .notDetermined: return "ask"
        default: return "no"
        }
    }
    func askLoc(_ reply: @escaping (Any?, String?) -> Void) {
        guard manager.authorizationStatus == .notDetermined else { reply(locState(), nil); return }
        locReplies.append(reply)
        manager.requestAlwaysAuthorization()
    }

    func locationManager(_ m: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let loc = locations.last else { return }
        ZoneAlert.shared.check(loc.coordinate, acc: loc.horizontalAccuracy)   // v22.58: 지역·이벤트 알림 (앱이 꺼져 있을 때만 보냄)
        if probeWaiting { probeWaiting = false; runProbe(loc) }
        if !tracking { checkMoving() }
        if tracking, let at = lookAt, loc.distance(from: at) < WalkTracker.lookStep { return }   // 정밀 위치는 250m마다 한 번만 이름을 찾는다
        place(for: loc)
    }

    private func place(for loc: CLLocation) {
        guard !lookBusy else { return }
        lookBusy = true; lookAt = loc
        let tr = PlaceTrace(auto: true)
        WalkTracker.lookup(loc, geocoder: geocoder, log: tr.add) { [weak self] place, tags in
            self?.lookBusy = false
            tr.save()
            self?.sync(place: place, tags: tags, at: loc.coordinate)
        }
    }

    // MARK: 장소 찾기 시험 (2026-10-19 경완: 알 주운 곳이 동까지만 나와서 원인을 보려고)
    // 게임 설정 › 운영자 › '장소 찾기 시험' → 지금 위치로 장소를 찾고, 단계마다 무엇을 받았는지 게임에 보여 준다.
    // 자동으로 찾은 최근 기록(PlaceTrace)도 함께 보낸다. Xcode 의 위치 흉내(GPX)로 가짜 위치에서도 시험할 수 있다.
    private var probeWaiting = false
    func probe() {
        let st = manager.authorizationStatus
        guard st == .authorizedAlways || st == .authorizedWhenInUse else {
            PhoneBridge.shared.sendProbe(["위치 권한이 없어요 (\(st.rawValue))"] + PlaceTrace.recent()); return
        }
        if let loc = manager.location, Date().timeIntervalSince(loc.timestamp) < 30 { runProbe(loc); return }
        probeWaiting = true
        manager.requestLocation()
    }
    private func runProbe(_ loc: CLLocation) {
        let tr = PlaceTrace(auto: false)
        tr.add(String(format: "위치 %.5f, %.5f (±%.0fm)", loc.coordinate.latitude, loc.coordinate.longitude, loc.horizontalAccuracy))
        WalkTracker.lookup(loc, geocoder: CLGeocoder(), log: tr.add) { place, tags in
            tr.add("테마: \(tags.isEmpty ? "없음" : tags.joined(separator: ", "))")
            PhoneBridge.shared.sendProbe(tr.lines + ["", "── 최근 자동 장소 찾기 ──"] + PlaceTrace.recent())
        }
    }

    // 좌표 → "서울 석촌동 석촌호수" 같은 이름 + 알 테마 태그. 런닝 경로(HealthSync)도 같이 쓴다
    static func lookup(_ loc: CLLocation, geocoder: CLGeocoder, log: ((String) -> Void)? = nil, done: @escaping (String?, [String]) -> Void) {
        geocoder.reverseGeocodeLocation(loc, preferredLocale: Locale(identifier: "ko_KR")) { marks, err in
            if let err { log?("동네 이름 오류: \(WalkTracker.errText(err))") }
            let p = marks?.first
            // 예: "서울 송파구 석촌동"
            let city = p?.administrativeArea.map(WalkTracker.shortCity)
            // "서울 서울특별시"처럼 겹치지 않게 모두 줄인 이름으로 비교한다
            let parts = [city, (p?.subAdministrativeArea ?? p?.locality).map(WalkTracker.shortCity), p?.subLocality].compactMap { $0 }.filter { !$0.isEmpty }
            var dedup: [String] = []
            for x in parts where !dedup.contains(x) { dedup.append(x) }
            let area = dedup.joined(separator: " ")
            // 2026-10-20 경완: 알 테마는 게임에 보이는 장소 하나로만 정한다 (예전엔 물가·바다·주변 250m 장소 종류를 다 붙였다)
            // 근처 건물·랜드마크를 하나 붙이고, 주변 장소 종류로 알의 테마를 정한다 (예: "석촌호수", 주유소 → gas)
            // 지도에 장소가 없으면: 그 자리 명소(areasOfInterest) → 주소가 아닌 건물 이름 순
            var fb = p?.areasOfInterest?.first(where: WalkTracker.isKorean)
            if fb == nil, let n = p?.name, WalkTracker.isKorean(n), !WalkTracker.isAddress(n, p) { fb = n }
            log?("동네: \(area.isEmpty ? "(없음)" : area)" + (fb.map { " · 그 자리 이름: \($0)" } ?? ""))
            WalkTracker.nearbyLandmark(loc, fallback: fb, log: log) { mark, near in
                // 2026-10-20 경완: 알 장소엔 시·동이 꼭 나오게 — 애플이 동네 이름을 못 주면 카카오 주소의 시·구·동으로
                let ar = area.isEmpty ? (WalkTracker.kakaoArea ?? "") : area
                if area.isEmpty, !ar.isEmpty { log?("동네(카카오): \(ar)") }
                let place = [ar, mark ?? ""].filter { !$0.isEmpty }.joined(separator: " ")
                log?("보낸 이름: \(place.isEmpty ? "(없음)" : place)")
                done(place.isEmpty ? nil : place, Array(near).sorted())
            }
        }
    }
    // "석촌동 123-4" 처럼 주소만 있는 이름은 장소 이름으로 쓰지 않는다
    private static func isAddress(_ n: String, _ p: CLPlacemark?) -> Bool {
        if let sub = p?.subThoroughfare, !sub.isEmpty, n.contains(sub) { return true }
        if let th = p?.thoroughfare, !th.isEmpty, n.hasPrefix(th) { return true }
        return n.range(of: #"\d+(-\d+)?(번지)?$"#, options: .regularExpression) != nil
    }

    // "서울특별시" → "서울", "경기도" → "경기"
    private static func shortCity(_ s: String) -> String {
        let provinces = ["경기도", "강원도", "충청북도", "충청남도", "전라북도", "전라남도", "경상북도", "경상남도", "제주도"]
        if s.hasSuffix("도") && !provinces.contains(s) && !s.hasSuffix("특별자치도") { return s }
        for suffix in ["특별자치시", "특별자치도", "특별시", "광역시", "도"] where s.hasSuffix(suffix) && s.count > suffix.count {
            return String(s.dropLast(suffix.count))
        }
        return s
    }

    // 장소 종류 → 게임의 알 테마(app.html THEMES 키)
    private static let themeOf: [MKPointOfInterestCategory: String] = [
        .park: "park", .nationalPark: "mountain", .campground: "park",
        .beach: "sea", .marina: "sea", .aquarium: "zoo", .zoo: "zoo",
        .gasStation: "gas", .evCharger: "station", .parking: "city",
        .publicTransport: "station", .airport: "airport",
        .school: "school", .university: "school", .library: "school", .museum: "school",
        .hospital: "hospital", .pharmacy: "hospital",
        .stadium: "sports", .fitnessCenter: "sports",
        .store: "city", .foodMarket: "city", .cafe: "bakery", .restaurant: "restaurant", .amusementPark: "amusement",
        .nightlife: "club", .theater: "concert", .movieTheater: "cinema",
        .bakery: "bakery", .laundry: "laundry", .police: "police", .fireStation: "firestation",
        .postOffice: "postoffice", .bank: "bank", .atm: "bank", .hotel: "hotel", .brewery: "pub", .winery: "pub"
    ]

    // 가까운 장소 이름(애플 지도에 있는 모든 종류: 명소·건물·식당·가게 등) + 반경 250m 안 장소 종류의 테마들
    // 2026-10-16 경완: 장소 종류 목록에 없어도 이름은 넣는다 (예전엔 약 40종류만 봤다)
    // 2026-10-17 경완: 한국어 이름이 없으면 동 이름만 남기지 말고 반경을 400m → 800m → 1.5km 로 넓혀 한국어 이름이 있는 가장 가까운 곳을 붙인다
    private static let landmarkRadii: [CLLocationDistance] = [400, 800, 1500]
    private static func nearbyLandmark(_ loc: CLLocation, fallback: String?, log: ((String) -> Void)?, done: @escaping (String?, Set<String>) -> Void) {
        // 카카오 키가 있으면 카카오 지도로 먼저 찾고, 못 찾으면 애플 지도로
        guard let key = kakaoKey else {
            log?("카카오 키 없음 → 애플 지도로 찾음")
            searchLandmark(loc, fallback: fallback, step: 0, tags: [], log: log, done: done); return
        }
        kakaoLandmark(loc, key: key, fallback: fallback, log: log) { name, tags in
            if let name { done(name, tags); return }
            searchLandmark(loc, fallback: fallback, step: 0, tags: [], log: log, done: done)
        }
    }

    // ── 카카오 지도 (2026-10-20 경완: 한국은 애플 지도가 주변 장소 목록을 주지 않아 카카오로) ──
    // 키는 저장소에 올리지 않는다: native/PokeGrow/kakao-key.txt (gitignore) 에 REST API 키 한 줄
    private static let kakaoKey: String? = {
        guard let url = Bundle.main.url(forResource: "kakao-key", withExtension: "txt"),
              let s = try? String(contentsOf: url, encoding: .utf8) else { return nil }
        let k = s.trimmingCharacters(in: .whitespacesAndNewlines)
        return k.isEmpty ? nil : k
    }()
    // 찾을 장소 종류 (카카오 카테고리 코드)
    private static let kakaoCats = ["AT4", "CT1", "SW8", "PO3", "SC4", "CE7", "FD6", "HP8", "BK9", "OL7", "MT1", "AD5", "PK6", "CS2"]
    private static let kakaoTheme: [String: String] = [
        "SW8": "station", "OL7": "gas", "SC4": "school", "HP8": "hospital", "PM9": "hospital",
        "CE7": "bakery", "FD6": "restaurant", "BK9": "bank", "AD5": "hotel", "MT1": "city", "CS2": "city", "PK6": "city", "공원": "park"
    ]
    // 마지막 카카오 찾기에서 받은 그 자리 시·구·동 (예: "서울 송파구 석촌동")
    private static var kakaoArea: String?
    private struct KakaoPlace { let name: String; let cat: String; let d: Double; var catName = "" }
    private static func kakaoGet(_ path: String, _ q: [URLQueryItem], key: String, done: @escaping ([[String: Any]], String?) -> Void) {
        var c = URLComponents(string: "https://dapi.kakao.com" + path)!
        c.queryItems = q
        var req = URLRequest(url: c.url!, timeoutInterval: 8)
        req.setValue("KakaoAK \(key)", forHTTPHeaderField: "Authorization")
        URLSession.shared.dataTask(with: req) { data, res, err in
            let code = (res as? HTTPURLResponse)?.statusCode ?? 0
            let json = data.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }
            let docs = json?["documents"] as? [[String: Any]] ?? []
            var e: String?
            if let err { e = err.localizedDescription }
            else if code != 200 { e = "HTTP \(code) \((json?["message"] as? String) ?? "")" }
            done(docs, e)
        }.resume()
    }
    private static func kakaoLandmark(_ loc: CLLocation, key: String, fallback: String?, log: ((String) -> Void)?, done: @escaping (String?, Set<String>) -> Void) {
        let finish: (String?, Set<String>) -> Void = { n, t in DispatchQueue.main.async { done(n, t) } }
        let x = String(loc.coordinate.longitude), y = String(loc.coordinate.latitude)
        let r = String(Int(landmarkRadii.last ?? 1500))
        let group = DispatchGroup(), lock = NSLock()
        var places: [KakaoPlace] = [], building: String?, area: String?, errs: [String] = [], counts: [String] = []
        kakaoArea = nil
        // 그 자리 건물 이름 (예: 롯데월드타워)
        group.enter()
        kakaoGet("/v2/local/geo/coord2address.json", [URLQueryItem(name: "x", value: x), URLQueryItem(name: "y", value: y)], key: key) { docs, e in
            let b = (docs.first?["road_address"] as? [String: Any])?["building_name"] as? String
            let ad = docs.first?["address"] as? [String: Any]
            var ws: [String] = []
            let rs: [String?] = [(ad?["region_1depth_name"] as? String).map(WalkTracker.shortCity)] + ((ad?["region_2depth_name"] as? String) ?? "").split(separator: " ").map { Optional(String($0)) } + [ad?["region_3depth_name"] as? String]
            for w in rs {
                if let w, !w.isEmpty, !ws.contains(w) { ws.append(w) }
            }
            lock.lock(); if let b, WalkTracker.isKorean(b) { building = b }; if !ws.isEmpty { area = ws.joined(separator: " ") }; if let e { errs.append("건물: \(e)") }; lock.unlock(); group.leave()
        }
        var reqs: [(String, String, [URLQueryItem])] = []
        for cat in kakaoCats { reqs.append((cat, "/v2/local/search/category.json", [URLQueryItem(name: "category_group_code", value: cat)])) }
        reqs.append(("공원", "/v2/local/search/keyword.json", [URLQueryItem(name: "query", value: "공원")]))
        for (cat, path, q) in reqs {
            group.enter()
            let common: [URLQueryItem] = [URLQueryItem(name: "x", value: x), URLQueryItem(name: "y", value: y), URLQueryItem(name: "radius", value: r), URLQueryItem(name: "sort", value: "distance"), URLQueryItem(name: "size", value: "5")]
            kakaoGet(path, q + common, key: key) { docs, e in
                let got = docs.compactMap { d -> KakaoPlace? in
                    guard let n = d["place_name"] as? String, !n.isEmpty, let ds = d["distance"] as? String, let dist = Double(ds) else { return nil }
                    // '공원' 낱말로 찾았어도 공원이 아니면(예: 공원부동산) 그 곳의 카테고리로
                    let cn = (d["category_name"] as? String) ?? ""
                    if cat == "공원", !cn.contains("공원") { return KakaoPlace(name: n, cat: (d["category_group_code"] as? String) ?? "", d: dist, catName: cn) }
                    return KakaoPlace(name: n, cat: cat, d: dist, catName: cn)
                }
                lock.lock(); places += got; counts.append("\(cat) \(got.count)"); if let e { errs.append("\(cat): \(e)") }; lock.unlock(); group.leave()
            }
        }
        group.notify(queue: .main) {
            log?("카카오: " + counts.sorted().joined(separator: ", "))
            if let e = errs.first { log?("카카오 오류: \(e)" + (errs.count > 1 ? " 외 \(errs.count - 1)건" : "")) }
            log?("카카오 그 자리 건물: \(building ?? "없음") · 동네: \(area ?? "없음")")
            kakaoArea = area
            let sorted = places.sorted { $0.d < $1.d }
            log?("카카오 가까운 곳: " + (sorted.prefix(3).map { "\($0.name) \(Int($0.d))m" }.joined(separator: ", ").nilIfEmpty ?? "없음"))
            // 2026-10-20 경완: 명소를 먼저 고르지 않는다. 그 자리 건물 → 그 자리 명소 이름(애플) → 1.5km 안 가장 가까운 곳 → (애플 지도로)
            // 알 테마는 고른 장소 하나의 종류로만 (건물·명소 이름이면 게임이 이름 낱말로 정한다)
            if let b = building { finish(b, []); return }
            if let fb = fallback, WalkTracker.isKorean(fb) { finish(fb, []); return }
            if let p = sorted.first {
                // 세부 종류(예: 여행 > 관광,명소 > 테마파크)도 'cat:' 으로 같이 보낸다 → 게임이 테마 낱말에 맞춰 본다 (태그는 쉼표로 나뉘니 쉼표는 · 로)
                var t: Set<String> = kakaoTheme[p.cat].map { [$0] } ?? []
                if !p.catName.isEmpty { t.insert("cat:" + p.catName.replacingOccurrences(of: " > ", with: ">").replacingOccurrences(of: ",", with: "·")) }
                finish(p.name, t); return
            }
            finish(nil, [])
        }
    }
    private static func searchLandmark(_ loc: CLLocation, fallback: String?, step: Int, tags: Set<String>, log: ((String) -> Void)?, done: @escaping (String?, Set<String>) -> Void) {
        let finish: (String?, Set<String>) -> Void = { n, t in DispatchQueue.main.async { done(n, t) } }
        guard step < landmarkRadii.count else {
            // 끝까지 못 찾으면: 그 자리 한국어 명소·건물 이름, 그것도 없으면 동네 이름만
            finish(fallback.flatMap { WalkTracker.isKorean($0) ? $0 : nil }, tags); return
        }
        let req = MKLocalPointsOfInterestRequest(center: loc.coordinate, radius: landmarkRadii[step])
        req.pointOfInterestFilter = .includingAll
        MKLocalSearch(request: req).start { res, err in
            let items = res?.mapItems ?? []
            if let log {
                let ko = items.compactMap(\.name).filter(WalkTracker.isKorean)
                var line = "\(Int(landmarkRadii[step]))m: 장소 \(items.count)곳 (한국어 이름 \(ko.count))"
                if let err { line += " · 오류: \(WalkTracker.errText(err))" }
                if let first = items.first?.name { line += " · 예: \(ko.first ?? first)" }
                log(line)
            }
            // 한국에서는 주변 장소 목록(POI) 요청이 '장소 없음'(MKError 4)으로 실패한다 → 낱말 검색으로 찾는다
            if step == 0, items.isEmpty, err != nil {
                keywordLandmark(loc, fallback: fallback, tags: tags, log: log, done: done); return
            }
            var bestKo: (String, CLLocationDistance, String?)?
            var bestAny: (MKMapItem, CLLocationDistance)?
            for item in items {
                guard let c = item.placemark.location else { continue }
                let d = c.distance(from: loc)
                guard let name = item.name, !name.isEmpty else { continue }
                if WalkTracker.isKorean(name) { if d < (bestKo?.1 ?? .infinity) { bestKo = (name, d, item.pointOfInterestCategory.flatMap { WalkTracker.themeOf[$0] }) } }
                else if d < (bestAny?.1 ?? .infinity) { bestAny = (item, d) }
            }
            // 첫 반경에 한국어 이름이 없고 그 자리 한국어 명소·건물 이름(fallback)이 있으면 그걸 쓴다
            if step == 0, bestKo == nil, let fb = fallback, WalkTracker.isKorean(fb) { finish(fb, tags); return }
            if let ko = bestKo { finish(ko.0, ko.2.map { [$0] } ?? []); return }
            // 이름이 영어뿐이면 그 자리를 한국어로 다시 찾아 보고, 없으면 반경을 넓힌다
            guard let any = bestAny, let at = any.0.placemark.location else {
                searchLandmark(loc, fallback: fallback, step: step + 1, tags: tags, log: log, done: done); return
            }
            WalkTracker.koGeocoder.reverseGeocodeLocation(at, preferredLocale: Locale(identifier: "ko_KR")) { marks, _ in
                log?("영어 이름(\(any.0.name ?? "")) 자리를 한국어로 다시 찾음 → \(marks?.first?.areasOfInterest?.first(where: WalkTracker.isKorean) ?? "없음")")
                if let ko = marks?.first?.areasOfInterest?.first(where: WalkTracker.isKorean) { finish(ko, tags) }
                else { searchLandmark(loc, fallback: fallback, step: step + 1, tags: tags, log: log, done: done) }
            }
        }
    }
    // 낱말 검색: 공원·역 같은 낱말로 1.5km 안을 한 번씩 찾아 모은 뒤, 400m → 800m → 1500m 안에서 가장 가까운 한국어 이름
    private static let landmarkWords = ["공원", "역", "명소", "호수", "광장", "시장", "학교", "도서관"]
    private static func keywordLandmark(_ loc: CLLocation, fallback: String?, tags: Set<String>, log: ((String) -> Void)?, done: @escaping (String?, Set<String>) -> Void) {
        let finish: (String?, Set<String>) -> Void = { n, t in DispatchQueue.main.async { done(n, t) } }
        let span = (landmarkRadii.last ?? 1500) * 2
        let region = MKCoordinateRegion(center: loc.coordinate, latitudinalMeters: span, longitudinalMeters: span)
        let group = DispatchGroup()
        var found: [MKMapItem] = [], lines: [String] = []
        let lock = NSLock()
        for word in landmarkWords {
            let req = MKLocalSearch.Request()
            req.naturalLanguageQuery = word
            req.region = region
            req.resultTypes = .pointOfInterest
            group.enter()
            MKLocalSearch(request: req).start { res, err in
                let items = res?.mapItems ?? []
                lock.lock()
                found += items
                var line = "  '\(word)': \(items.count)곳"
                if let err { line += " · 오류: \(WalkTracker.errText(err))" }
                lines.append(line)
                lock.unlock()
                group.leave()
            }
        }
        group.notify(queue: .main) {
            log?("낱말로 다시 찾기 (\(Int(span / 2))m 안):")
            lines.forEach { log?($0) }
            var near: [(String, CLLocationDistance, String?)] = []
            for item in found {
                guard let c = item.placemark.location else { continue }
                let d = c.distance(from: loc)
                if let name = item.name, WalkTracker.isKorean(name) { near.append((name, d, item.pointOfInterestCategory.flatMap { WalkTracker.themeOf[$0] })) }
            }
            near.sort { $0.1 < $1.1 }
            log?("가까운 곳: " + (near.prefix(3).map { "\($0.0) \(Int($0.1))m" }.joined(separator: ", ").nilIfEmpty ?? "없음"))
            for r in landmarkRadii {
                // 400m 안에 없고 그 자리 한국어 명소·건물 이름(fallback)이 있으면 그걸 먼저 쓴다 (POI 요청 때와 같은 순서)
                if r == landmarkRadii.first, !near.contains(where: { $0.1 <= r }), let fb = fallback, WalkTracker.isKorean(fb) { finish(fb, []); return }
                if let hit = near.first(where: { $0.1 <= r }) { finish(hit.0, hit.2.map { [$0] } ?? []); return }
            }
            finish(fallback.flatMap { WalkTracker.isKorean($0) ? $0 : nil }, tags)
        }
    }
    private static let koGeocoder = CLGeocoder()
    static func errText(_ e: Error) -> String {
        let n = e as NSError
        if n.domain == MKErrorDomain, n.code == Int(MKError.Code.loadingThrottled.rawValue) { return "요청이 너무 많아 애플 지도가 막음" }
        if n.domain == kCLErrorDomain, n.code == CLError.Code.network.rawValue { return "네트워크 또는 요청 제한 (CLError.network)" }
        return "\(n.domain) \(n.code) \(n.localizedDescription)"
    }
    static func isKorean(_ s: String) -> Bool { s.unicodeScalars.contains { (0xAC00...0xD7A3).contains($0.value) } }

    func locationManager(_ m: CLLocationManager, didFailWithError error: Error) {
        if probeWaiting { probeWaiting = false; PhoneBridge.shared.sendProbe(["위치를 못 받았어요: \(WalkTracker.errText(error))"] + PlaceTrace.recent()) }
        sync(place: nil, tags: [])
    }

    // 지난번 이후 걸은 거리를 만보기에서 읽는다 (만보기는 최근 7일치만 갖고 있다)
    // at: 걸은 곳 좌표 (작업실 지도의 출현 지역 확인용). 위치를 모르면 nil
    private func sync(place: String?, tags: [String] = [], at: CLLocationCoordinate2D? = nil) {
        // detectRuns()  2026-11-05 경완 '런닝 기록 개념 빼기': 달리기 구간도 그냥 만보기 거리(움직인 거리)로 이미 들어간다
        WatchWalk.shared.sync()   // 워치만 차고 걸은 거리 (아이폰이 잠겨 있으면 건강 앱을 못 읽어 다음에)
        guard !busy, CMPedometer.isDistanceAvailable() else { return }
        busy = true
        let now = Date()
        let last = Date(timeIntervalSince1970: UserDefaults.standard.double(forKey: lastKey))
        let from = max(last, now.addingTimeInterval(-7 * 24 * 3600))
        guard now.timeIntervalSince(from) > 60 else { busy = false; return }
        pedometer.queryPedometerData(from: from, to: now) { [weak self] data, error in
            DispatchQueue.main.async {
                guard let self else { return }
                self.busy = false
                guard error == nil, let meters = data?.distance?.doubleValue else { return }
                UserDefaults.standard.set(now.timeIntervalSince1970, forKey: self.lastKey)
                let km = meters / 1000
                if km >= 0.01 { PhoneBridge.shared.enqueueWalk(km: km, place: place ?? "", tags: tags, at: at) }
            }
        }
    }

    // MARK: 자동 런닝 기록
    // 런닝 시작을 누르지 않아도, 모션 기록에서 '달리기' 구간(5분 이상)을 찾아
    // 그 구간 거리를 만보기로 재고 0.5km 이상이면 런닝 기록으로 보낸다.
    private func detectRuns() {
        guard CMMotionActivityManager.isActivityAvailable(), !runBusy else { return }
        let now = Date()
        // 처음에는 지난 2일을 본다 (건강 앱·워치 기록과 겹치면 게임이 한 번만 넣는다)
        if UserDefaults.standard.object(forKey: runKey) == nil {
            UserDefaults.standard.set(now.addingTimeInterval(-2 * 24 * 3600).timeIntervalSince1970, forKey: runKey)
        }
        let last = Date(timeIntervalSince1970: UserDefaults.standard.double(forKey: runKey))
        // 지금 달리는 중일 수 있으니 마지막 10분은 다음에 본다
        let to = now.addingTimeInterval(-10 * 60)
        let from = max(last, now.addingTimeInterval(-7 * 24 * 3600))
        guard to.timeIntervalSince(from) > 60 else { return }
        runBusy = true
        activity.queryActivityStarting(from: from, to: to, to: .main) { [weak self] acts, error in
            guard let self else { return }
            guard error == nil, let acts else { self.runBusy = false; return }
            // 달리기 구간 모으기 (2분 안쪽으로 끊긴 건 이어 붙인다)
            var segs: [(Date, Date)] = []
            for (i, a) in acts.enumerated() {
                let end = i + 1 < acts.count ? acts[i + 1].startDate : to
                guard a.running, a.confidence != .low else { continue }
                if let lastSeg = segs.last, a.startDate.timeIntervalSince(lastSeg.1) < 120 {
                    segs[segs.count - 1].1 = end
                } else {
                    segs.append((a.startDate, end))
                }
            }
            // 끝나지 않은 구간이 있으면 그 시작 전까지만 확인한 것으로 둔다
            var checked = to
            if let lastSeg = segs.last, to.timeIntervalSince(lastSeg.1) < 120 {
                checked = lastSeg.0
                segs.removeLast()
            }
            segs = segs.filter { $0.1.timeIntervalSince($0.0) >= 5 * 60 }
            let group = DispatchGroup()
            for (start, end) in segs {
                group.enter()
                self.pedometer.queryPedometerData(from: start, to: end) { data, _ in
                    DispatchQueue.main.async {
                        let km = (data?.distance?.doubleValue ?? 0) / 1000
                        if km >= 0.5 {
                            PhoneBridge.shared.enqueueRun(km: km, start: start.timeIntervalSince1970, end: end.timeIntervalSince1970, kind: 1)
                        }
                        group.leave()
                    }
                }
            }
            group.notify(queue: .main) {
                UserDefaults.standard.set(checked.timeIntervalSince1970, forKey: self.runKey)
                self.runBusy = false
            }
        }
    }
}


// 장소 찾기 기록: 자동으로 찾을 때마다 단계별 결과를 남긴다 (최근 8번, 장소 찾기 시험에서 보여 준다)
final class PlaceTrace {
    private(set) var lines: [String] = []
    private let auto: Bool
    private static let key = "placeTrace"
    init(auto: Bool) {
        self.auto = auto
        let f = DateFormatter(); f.dateFormat = "M/d HH:mm:ss"
        let bg = UIApplication.shared.applicationState == .active ? "앱 켜짐" : "앱 꺼짐(백그라운드)"
        lines.append("[\(f.string(from: Date())) · \(auto ? "자동" : "시험") · \(bg)]")
    }
    // 지도·위치 콜백은 메인 스레드로 오지만, 혹시 아니면 메인으로 옮겨 붙인다
    func add(_ s: String) { if Thread.isMainThread { lines.append(s) } else { DispatchQueue.main.async { self.lines.append(s) } } }
    func save() {
        guard auto else { return }
        let keep = { var all = UserDefaults.standard.array(forKey: PlaceTrace.key) as? [[String]] ?? []; all.append(self.lines); UserDefaults.standard.set(Array(all.suffix(8)), forKey: PlaceTrace.key) }
        if Thread.isMainThread { keep() } else { DispatchQueue.main.async(execute: keep) }
    }
    static func recent() -> [String] {
        let all = UserDefaults.standard.array(forKey: key) as? [[String]] ?? []
        return all.isEmpty ? ["(아직 기록 없음)"] : all.reversed().flatMap { $0 + [""] }
    }
}

private extension String {
    var nilIfEmpty: String? { isEmpty ? nil : self }
}

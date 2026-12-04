const CACHE_NAME = "java-notes-v92";
const APP_SHELL = [
    "./learning-focus.js", "./learning-focus.css",
    "./assets/themes/xiaolin/panel-01.png",
    "./assets/themes/xiaolin/panel-02.png",
    "./assets/themes/xiaolin/panel-03.png",
    "./assets/themes/xiaolin/panel-04.png",
    "./assets/themes/xiaolin/panel-05.png",
    "./assets/themes/xiaolin/panel-06.png",
    "./assets/themes/xiaolin/panel-07.png",
    "./assets/themes/xiaolin/panel-08.png",
    "./assets/themes/xiaolin/panel-09.png",
    "./assets/themes/xiaolin/panel-10.png",
    "./assets/themes/xiaolin/panel-11.png",
    "./assets/themes/xiaolin/panel-12.png",


    "./data/xiaolin/importance.js", "./xiaolin-core.js", "./xiaolin-view.js", "./xiaolin-module.js", "./xiaolin.css", "./data/xiaolin/catalog.js", "./data/xiaolin/java.json", "./data/xiaolin/collections.json", "./data/xiaolin/juc.json", "./data/xiaolin/jvm.json", "./data/xiaolin/spring.json", "./data/xiaolin/mysql.json", "./data/xiaolin/redis.json", "./data/xiaolin/network.json", "./data/xiaolin/os.json", "./data/xiaolin/data.json", "./data/xiaolin/mq.json", "./data/xiaolin/cap.json", "./data/xiaolin/systemdesign.json", "./data/xiaolin/linux.json", "./data/xiaolin/git.json", "./data/xiaolin/docker.json", "./data/xiaolin/win.json",
    "./assets/themes/tatsumaki-study.jpg",
    "./assets/themes/tatsumaki-dossier.jpg",
    "./assets/themes/tatsumaki-power.jpg",
    "./assets/themes/tatsumaki-calm.jpg",
    "./assets/themes/tatsumaki-reach.jpg",
    "./assets/themes/tatsumaki-welcome.jpg",
    "./assets/themes/tatsumaki-wink.jpg",
    "./assets/themes/tatsumaki-panorama.png",
    "./assets/themes/tatsumaki-review.png",
    "./assets/themes/tatsumaki-annotations.jpg",
    "./assets/themes/tatsumaki-brand.png",
    "./assets/themes/tatsumaki-avatar.png",
    "./assets/themes/tatsumaki-uniform.jpg",
    "./workspace-tatsumaki-resources.css", "./workspace-tatsumaki-controls.css",
    "./workspace-tatsumaki.css", "./workspace-tatsumaki.js",
    "./annotation-data.js", "./annotation-core.js", "./annotation.js", "./annotation.css",
    "./data/java-learning-language.js", "./data/java-learning-runtime.js",
    "./java-learning-core.js", "./java-learning-view.js", "./data/java-interview-paths.js",
    "./java-learning-atlas.js", "./data/java-learning-routes.js",
    "./java-learning-courses.js", "./data/java-course-foundations.js", "./data/java-course-application.js", "./data/java-course-systems.js", "./data/java-course-routes.js",
    "./java-learning-reading.js", "./data/java-learning-xiaolin.js",
    "./mindmap-core.js", "./mindmap-module.js", "./mindmap.css",
    "./glossary-data.js", "./glossary-core.js", "./glossary.js", "./glossary.css", "./glossary-highlighter.js", "./glossary-highlighter.css",
    "./resume-question-expansion.js", "./resume-claims.js", "./resume-workbench.js", "./resume-workbench.css",
    "./command-guide.js", "./command-guide.css", "./data/command-guide.js",
    "./assets/guides/core-40.md", "./assets/guides/java-backend-commands.md",
    "./data/question-curation.js",
    "./workspace-theme.js", "./workspace-theme.css",
    "./workspace-shell.js", "./workspace-shell.css", "./workspace-timer.js", "./workspace-timer.css",
    "./workspace-controls.js", "./workspace-controls.css",
    "./app-updates.js", "./mobile-orientation.js", "./update.html",
    "./data/question-bank.js", "./study-core.js", "./study-module.js", "./interview-module.js", "./study-workspace.css",
    "./assets/interviews/lx-2026-09-08.html", "./assets/interviews/lx-2026-09-08.md",
    "./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png",
    "./resume-data.js", "./resume-module.js", "./recruitment.css", "./career-workspace.css", "./recruitment-module.js", "./data/recruitment-jobs.json",
    "./assets/resume/sun-te-resume.pdf",
    "./assets/resume/zhishu-interview-guide.docx",
    "./assets/resume/yonyou-interview-guide.docx",
    "./assets/resume/beiruan-interview-guide.docx"
];

self.addEventListener("install", event => {
    event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(
        APP_SHELL.map(asset => new Request(asset, { cache: "reload" }))
    )).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("message", event => {
    if (event.data?.type === "APP_VERSION") event.ports[0]?.postMessage({ version: CACHE_NAME.replace("java-notes-v", "") });
    if (event.data?.type === "SKIP_WAITING") event.waitUntil(self.skipWaiting());
});

self.addEventListener("fetch", event => {
    if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;

    const requestUrl = new URL(event.request.url);
    if (requestUrl.pathname.endsWith("/version.json")) {
        event.respondWith(fetch(event.request, { cache: "no-store" }));
        return;
    }
    if (requestUrl.pathname.endsWith("/data/recruitment-jobs.json")) {
        event.respondWith(
            fetch(event.request)
                .then(response => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then(cache => cache.put("./data/recruitment-jobs.json", copy));
                    }
                    return response;
                })
                .catch(() => caches.match("./data/recruitment-jobs.json"))
        );
        return;
    }

    // Precached documents must open their own content, including while offline.
    const isCachedAsset = APP_SHELL.some(asset => asset !== "./" && asset !== "./index.html" &&
        new URL(asset, self.location.href).pathname === requestUrl.pathname);
    if (event.request.mode === "navigate" && !isCachedAsset) {
        event.respondWith(
            fetch(event.request, { cache: "no-cache" })
                .then(response => {
                    if (response.ok) event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put("./index.html", response.clone())));
                    return response;
                })
                .catch(() => caches.match("./index.html"))
        );
        return;
    }

    event.respondWith(
        caches.open(CACHE_NAME).then(async cache => {
            const exact = await cache.match(event.request);
            if (exact) return exact;
            try {
                const response = await fetch(event.request, { cache: "no-cache" });
                if (response.ok) event.waitUntil(cache.put(event.request, response.clone()));
                return response;
            } catch (error) {
                // An offline, newly versioned URL can still use the installed shell.
                const fallback = isCachedAsset && await cache.match(event.request, { ignoreSearch: true });
                if (fallback) return fallback;
                throw error;
            }
        })
    );
});

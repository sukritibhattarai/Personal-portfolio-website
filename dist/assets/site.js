(function () {
  var config = {
    bookingUrl: "",
    googleAnalyticsId: "G-4TZ8741NB2",
    metaPixelId: "1484989446941700"
  };

  function loadGoogleAnalytics() {
    if (!config.googleAnalyticsId || window.__sukritiGaLoaded) return;
    window.__sukritiGaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", config.googleAnalyticsId, {
      anonymize_ip: true,
      send_page_view: true
    });

    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(config.googleAnalyticsId);
    document.head.appendChild(script);
  }

  function loadMetaPixel() {
    if (!config.metaPixelId || window.__sukritiMetaPixelLoaded) return;
    window.__sukritiMetaPixelLoaded = true;
    /* Meta's standard loader, delayed until the visitor allows measurement. */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", config.metaPixelId);
    window.fbq("track", "PageView");
  }

  function loadMeasurementTools() {
    loadGoogleAnalytics();
    loadMetaPixel();
  }

  function setAnalyticsConsent(choice) {
    try {
      localStorage.setItem("sukriti_analytics_consent", choice);
    } catch (error) {
      // Analytics still follows the visitor's choice for the current page.
    }
    if (choice === "granted") loadMeasurementTools();
  }

  function initializeAnalytics() {
    var savedConsent = null;
    try {
      savedConsent = localStorage.getItem("sukriti_analytics_consent");
    } catch (error) {
      // Storage can be unavailable in private browsing or hardened browsers.
    }

    if (savedConsent === "granted") {
      loadMeasurementTools();
      return;
    }
    if (savedConsent === "denied") return;

    var privacyControlEnabled = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
    if (privacyControlEnabled) {
      setAnalyticsConsent("denied");
      return;
    }

    var notice = document.createElement("section");
    notice.className = "analytics-consent";
    notice.setAttribute("aria-labelledby", "analytics-consent-title");
    notice.innerHTML = '<p class="analytics-consent-title" id="analytics-consent-title">Privacy choice</p><p>May I use analytics and marketing measurement to understand website visits and improve this site?</p><div class="analytics-consent-actions"><button type="button" data-analytics-choice="denied">No thanks</button><button type="button" class="analytics-consent-accept" data-analytics-choice="granted">Allow measurement</button></div>';
    notice.addEventListener("click", function (event) {
      var button = event.target.closest("[data-analytics-choice]");
      if (!button) return;
      setAnalyticsConsent(button.getAttribute("data-analytics-choice"));
      notice.remove();
    });
    document.body.appendChild(notice);
  }

  initializeAnalytics();

  var menuButton = document.querySelector(".menu-button");
  var nav = document.querySelector(".site-nav");
  if (menuButton && nav) {
    menuButton.addEventListener("click", function () {
      var open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!open));
      menuButton.setAttribute("aria-label", open ? "Open navigation" : "Close navigation");
      nav.classList.toggle("open", !open);
      document.body.classList.toggle("menu-open", !open);
    });
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Open navigation");
        nav.classList.remove("open");
        document.body.classList.remove("menu-open");
      });
    });
  }

  document.querySelectorAll("[data-booking]").forEach(function (link) {
    if (config.bookingUrl) {
      link.href = config.bookingUrl;
      link.target = "_blank";
      link.rel = "noopener";
    }
  });

  var form = document.querySelector("#consultation-form");
  if (form) {
    var status = form.querySelector(".form-status");
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      button.textContent = "Sending your request…";
      form.setAttribute("aria-busy", "true");
      status.textContent = "Sending your consultation request…";
      status.classList.remove("error");
      status.classList.add("show");

      var localPreview = ["localhost", "127.0.0.1", "[::1]"].indexOf(window.location.hostname) !== -1;
      var formEndpoint = localPreview ? "/__formsubmit" : "https://formsubmit.co/ajax/bhattaraisukriti71@gmail.com";

      fetch(formEndpoint, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form)
      })
        .then(function (response) {
          return response.json().then(function (data) {
            return { ok: response.ok, data: data };
          });
        })
        .then(function (result) {
          var delivered = result.ok && (result.data.success === true || result.data.success === "true");
          if (!delivered) throw new Error(result.data.message || "Form delivery failed");
          form.reset();
          status.textContent = "Thank you! Your consultation request was sent successfully. I’ll reply to your email as soon as possible.";
        })
        .catch(function () {
          status.textContent = "Your request could not be sent right now. Please email bhattaraisukriti71@gmail.com directly.";
          status.classList.add("error");
        })
        .finally(function () {
          button.disabled = false;
          button.textContent = "Book a Free Consultation Call";
          form.removeAttribute("aria-busy");
        });
    });
  }

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();

  var observer = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 }) : null;
  document.querySelectorAll(".reveal").forEach(function (item) {
    if (observer) observer.observe(item);
    else item.classList.add("is-visible");
  });
})();

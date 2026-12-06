(() => {
  "use strict";

  const SUPABASE_FUNCTIONS_BASE = "https://wnmyermxwujdgfqmlngx.supabase.co/functions/v1";
  const CANONICAL_ORIGIN = "https://global-career-ai.vercel.app";

  const ERROR_MESSAGES = {
    origin_not_allowed: "المصدر غير مصرح به. يرجى فتح المنصة من الرابط الرسمي المعتمد.",
    request_too_large: "حجم البيانات المرسلة أكبر من الحد المسموح به.",
    invalid_json: "تعذر قراءة البيانات المرسلة بصيغة صحيحة.",
    authentication_required: "يجب تسجيل الدخول أولًا لإتمام هذا الإجراء.",
    invalid_session: "انتهت صلاحية الجلسة أو أنها غير صالحة. يرجى تسجيل الدخول مرة أخرى.",
    unauthorized: "غير مصرح لك بتنفيذ هذا الإجراء.",
    billing_not_configured: "نظام الفوترة قيد التهيئة حاليًا.",
    employer_billing_not_configured: "نظام فوترة أصحاب العمل قيد التهيئة حاليًا.",
    employer_authorization_failed: "يلزم أن تكون المنشأة موثقة وأن تكون عضوًا مخولًا فيها لإدارة الفوترة.",
    employer_subscription_already_active: "يوجد اشتراك نشط بالفعل لهذه المنشأة.",
    employer_trial_already_reserved_or_used: "تم حجز الفترة التجريبية أو استخدامها مسبقًا لهذه المنشأة.",
    checkout_session_reconciliation_pending: "تم استلام الطلب وجارٍ التحقق من حالة الجلسة؛ راجع حالة الاشتراك بعد قليل.",
    employer_subscription_required: "يلزم وجود اشتراك نشط للمنشأة قبل إرسال الوظيفة للمراجعة.",
    employer_requirements_not_met: "تأكد من توثيق المنشأة وقبول الإقرار والشروط قبل إرسال الوظيفة.",
    draft_not_found_or_not_owned: "المسودة غير موجودة أو لا تملك صلاحية تعديلها.",
    payment_provider_unavailable: "مزود الدفع غير متاح مؤقتًا. يرجى المحاولة بعد قليل.",
    request_failed: "حدث خطأ غير متوقع أثناء معالجة الطلب.",
  };

  function getFriendlyError(payload, fallback = "تعذر إتمام العملية حاليًا.") {
    if (!payload) return fallback;
    if (typeof payload === "string") return payload;
    const code = typeof payload.error === "string" ? payload.error : "";
    if (code && ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];
    if (typeof payload.message === "string" && payload.message.trim()) return payload.message.trim();
    return fallback;
  }

  function createIdempotencyKey() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function buildHeaders({ accessToken, anonKey, extraHeaders = {} } = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...extraHeaders,
    };
    if (anonKey) {
      headers["apikey"] = anonKey;
    }
    if (accessToken) {
      headers["Authorization"] = `Bearer ${accessToken}`;
    }
    return headers;
  }

  async function invokeFunction(functionName, {
    body = {},
    accessToken = "",
    anonKey = "",
    extraHeaders = {},
    timeoutMs = 20000,
    fallbackError = "تعذر إتمام الطلب حاليًا.",
  } = {}) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

    try {
      const response = await fetch(`${SUPABASE_FUNCTIONS_BASE}/${functionName}`, {
        method: "POST",
        headers: buildHeaders({ accessToken, anonKey, extraHeaders }),
        body: JSON.stringify(body),
        signal: controller ? controller.signal : undefined,
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        const err = new Error(getFriendlyError(data, fallbackError));
        err.status = response.status;
        err.code = data?.error || "http_error";
        err.data = data;
        throw err;
      }

      return data;
    } catch (error) {
      if (error?.name === "AbortError") {
        const timeoutErr = new Error("انتهت مهلة الاتصال بالخادم. يرجى المحاولة مرة أخرى.");
        timeoutErr.status = 408;
        timeoutErr.code = "request_timeout";
        throw timeoutErr;
      }
      throw error;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function searchJobs(params = {}, authOptions = {}) {
    return invokeFunction("smooth-endpoint", {
      body: {
        keyword: params.keyword ?? "",
        country: params.country ?? "",
        experience: params.experience ?? "",
        remote_only: Boolean(params.remote_only),
        limit: params.limit ?? 60,
      },
      ...authOptions,
      fallbackError: "تعذر جلب الوظائف حاليًا.",
    });
  }

  async function createCandidateCheckout({ plan, idempotencyKey, accessToken, anonKey }) {
    return invokeFunction("create-checkout-session", {
      body: {
        plan,
        idempotency_key: idempotencyKey || createIdempotencyKey(),
      },
      accessToken,
      anonKey,
      fallbackError: "تعذر بدء جلسة الاشتراك.",
    });
  }

  async function createCandidateBillingPortal({ accessToken, anonKey }) {
    return invokeFunction("create-billing-portal", {
      body: {},
      accessToken,
      anonKey,
      fallbackError: "تعذر فتح بوابة إدارة الاشتراك.",
    });
  }

  async function createEmployerCheckout({ organizationId, plan, idempotencyKey, accessToken, anonKey }) {
    return invokeFunction("create-employer-checkout-session", {
      body: {
        organization_id: organizationId,
        plan,
        idempotency_key: idempotencyKey || createIdempotencyKey(),
      },
      accessToken,
      anonKey,
      fallbackError: "تعذر بدء جلسة اشتراك المنشأة.",
    });
  }

  async function createEmployerBillingPortal({ organizationId, accessToken, anonKey }) {
    return invokeFunction("create-employer-billing-portal", {
      body: {
        organization_id: organizationId,
      },
      accessToken,
      anonKey,
      fallbackError: "تعذر فتح بوابة فوترة المنشأة.",
    });
  }

  async function submitEmployerJob({ jobId, accessToken, anonKey }) {
    return invokeFunction("employer-job-submit", {
      body: {
        job_id: jobId,
      },
      accessToken,
      anonKey,
      fallbackError: "تعذر إرسال الوظيفة للمراجعة.",
    });
  }

  async function submitEmployerComplaint(complaintPayload, { accessToken, anonKey }) {
    return invokeFunction("job-report-review", {
      body: {
        action: "submit_employer_complaint",
        ...complaintPayload,
      },
      accessToken,
      anonKey,
      fallbackError: "تعذر إرسال البلاغ أو الشكوى.",
    });
  }

  async function adminReviewEmployer(payload, { accessToken, anonKey }) {
    return invokeFunction("employer-admin-review", {
      body: payload,
      accessToken,
      anonKey,
      fallbackError: "تعذر تنفيذ إجراء مراجعة المنشأة أو الوظيفة.",
    });
  }

  async function adminReviewReports(payload, { accessToken, anonKey }) {
    return invokeFunction("job-report-review", {
      body: payload,
      accessToken,
      anonKey,
      fallbackError: "تعذر تنفيذ إجراء مراجعة البلاغات أو جودة المصادر.",
    });
  }

  window.CareerCore = {
    functionsBase: SUPABASE_FUNCTIONS_BASE,
    canonicalOrigin: CANONICAL_ORIGIN,
    createIdempotencyKey,
    getFriendlyError,
    invokeFunction,
    searchJobs,
    createCandidateCheckout,
    createCandidateBillingPortal,
    createEmployerCheckout,
    createEmployerBillingPortal,
    submitEmployerJob,
    submitEmployerComplaint,
    adminReviewEmployer,
    adminReviewReports,
  };
})();

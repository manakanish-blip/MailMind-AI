// ==========================================
// MAILMIND AI - AI EMAIL PRIORITY SORTING
// ==========================================

let emails = [];
let selectedEmailId = null;
let currentFilter = "all";
let searchQuery = "";

let savedAnalyses = {};
let savedPriorities = {};


// ==========================================
// DOM ELEMENTS
// ==========================================

const emailList = document.getElementById("emailList");
const analyzeBtn = document.getElementById("analyzeBtn");
const generateReplyBtn = document.getElementById("generateReply");
const replyText = document.getElementById("replyText");
const replyTone = document.getElementById("replyTone");
const replyLength = document.getElementById("replyLength");
const toast = document.getElementById("toast");

const refreshBtn = document.getElementById("refreshBtn");
const connectBtn = document.getElementById("connectBtn");
const emailSearch = document.getElementById("emailSearch");
const saveDraftBtn = document.getElementById("saveDraft");

const sendReplyBtn = document.getElementById("sendReply");
const sendReplyStatus = document.getElementById("sendReplyStatus");


// ==========================================
// PRIORITY SORTING STATE
// ==========================================

let priorityButton = null;
let isClassifying = false;
let prioritySortEnabled = true;

const priorityOrder = {
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3
};


// ==========================================
// TOAST NOTIFICATION
// ==========================================

function showToast(message) {
    if (!toast) {
        console.log(message);
        return;
    }

    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}


// ==========================================
// HTML ESCAPING
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


// ==========================================
// DATE FORMATTING
// ==========================================

function formatEmailDate(dateString) {
    if (!dateString) return "";

    const date = new Date(dateString);

    if (isNaN(date.getTime())) return "";

    const today = new Date();

    if (date.toDateString() === today.toDateString()) {
        return date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === yesterday.toDateString()) {
        return "Yesterday";
    }

    return date.toLocaleDateString([], {
        month: "short",
        day: "numeric"
    });
}


// ==========================================
// SENDER NAME
// ==========================================

function getSenderName(sender) {
    if (!sender) return "Unknown sender";

    const match = sender.match(/^(.*?)\s*<.*>$/);

    if (match && match[1].trim()) {
        return match[1]
            .replace(/^["']|["']$/g, "")
            .trim();
    }

    return sender;
}


// ==========================================
// SELECTED EMAIL
// ==========================================

function getSelectedEmail() {
    return emails.find(
        email => String(email.id) === String(selectedEmailId)
    );
}


// ==========================================
// AVATAR COLORS
// ==========================================

function getAvatarColor(index) {
    const colors = [
        "purple-bg",
        "blue-bg",
        "green-bg",
        "orange-bg",
        "pink-bg"
    ];

    return colors[index % colors.length];
}


// ==========================================
// PRIORITY HELPERS
// ==========================================

function getEmailPriority(emailId) {
    const saved = savedPriorities[String(emailId)];
    return saved ? saved.priority : null;
}


function getPriorityBadge(priority) {
    if (!priority) return "";

    const styles = {
        HIGH: {
            label: "High Priority",
            color: "#ff5c70",
            background: "rgba(255, 92, 112, 0.12)"
        },

        MEDIUM: {
            label: "Medium Priority",
            color: "#f0ad4e",
            background: "rgba(240, 173, 78, 0.12)"
        },

        LOW: {
            label: "Low Priority",
            color: "#38c98a",
            background: "rgba(56, 201, 138, 0.12)"
        }
    };

    const style = styles[priority];

    if (!style) return "";

    return `
        <span class="tag"
            style="
                color:${style.color};
                background:${style.background};
                border:1px solid ${style.color}40;
            ">
            ${style.label}
        </span>
    `;
}


// ==========================================
// LOAD SAVED AI ANALYSES
// ==========================================

async function loadSavedAnalyses() {
    try {
        const response = await fetch("/api/analyses");
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("Could not load saved analyses.");
        }

        savedAnalyses = data.analyses || {};

        console.log(
            "Saved AI analyses loaded:",
            Object.keys(savedAnalyses).length
        );

    } catch (error) {
        console.error("Saved analysis loading error:", error);
        savedAnalyses = {};
    }
}


// ==========================================
// LOAD SAVED PRIORITIES
// ==========================================

async function loadSavedPriorities() {
    try {
        const response = await fetch("/api/priorities");
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("Could not load saved priorities.");
        }

        savedPriorities = data.priorities || {};

        console.log(
            "Saved email priorities loaded:",
            Object.keys(savedPriorities).length
        );

    } catch (error) {
        console.error("Priority loading error:", error);
        savedPriorities = {};
    }
}


// ==========================================
// CREATE PRIORITY CONTROLS
// ==========================================

function createPriorityControls() {
    if (priorityButton || !emailList) return;

    const controls = document.createElement("div");
    controls.id = "priorityControls";

    controls.style.cssText = `
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:12px;
        flex-wrap:wrap;
        padding:12px 15px;
        margin-bottom:12px;
        border-radius:12px;
        background:rgba(149,112,255,0.08);
        border:1px solid rgba(149,112,255,0.2);
    `;

    const description = document.createElement("div");

    description.innerHTML = `
        <strong style="font-size:13px;">
            <i class="fa-solid fa-wand-magic-sparkles"
               style="color:#9570ff;"></i>
            AI Priority Sorting
        </strong>
        <div style="font-size:11px;opacity:.7;margin-top:4px;">
            Organize emails by importance
        </div>
    `;

    priorityButton = document.createElement("button");
    priorityButton.type = "button";
    priorityButton.id = "prioritizeInboxBtn";

    priorityButton.innerHTML = `
        <i class="fa-solid fa-bolt"></i>
        Prioritize Inbox
    `;

    priorityButton.style.cssText = `
        background:#9570ff;
        color:white;
        border:none;
        padding:10px 14px;
        border-radius:8px;
        font-size:12px;
        font-weight:600;
        cursor:pointer;
    `;

    priorityButton.addEventListener("click", classifyInboxEmails);

    controls.appendChild(description);
    controls.appendChild(priorityButton);

    emailList.parentNode.insertBefore(controls, emailList);
}


// ==========================================
// SORT EMAILS BY AI PRIORITY
// ==========================================

function getSortedEmails() {
    const sorted = [...emails];

    if (!prioritySortEnabled) {
        return sorted;
    }

    sorted.sort((a, b) => {
        const priorityA = getEmailPriority(a.id);
        const priorityB = getEmailPriority(b.id);

        const orderA = priorityOrder[priorityA] || 4;
        const orderB = priorityOrder[priorityB] || 4;

        return orderA - orderB;
    });

    return sorted;
}


// ==========================================
// LOAD REAL GMAIL EMAILS
// ==========================================

async function loadGmailEmails() {
    if (!emailList) return;

    emailList.innerHTML = `
        <div style="padding:35px;text-align:center;">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <p>Loading your Gmail inbox...</p>
        </div>
    `;

    try {
        await loadSavedAnalyses();
        await loadSavedPriorities();

        const response = await fetch("/api/emails");
        const data = await response.json();

        if (!response.ok || !data.success) {
            emails = [];

            emailList.innerHTML = `
                <div style="padding:30px;text-align:center;">
                    <i class="fa-solid fa-circle-exclamation"></i>
                    <p>${escapeHTML(data.error || "Unable to load Gmail.")}</p>
                </div>
            `;

            showToast(
                response.status === 401
                    ? "Please connect your Gmail account."
                    : "Unable to load emails."
            );

            updateStatistics();
            updateInboxFooter();

            return;
        }

        emails = data.emails || [];

        createPriorityControls();

        if (emails.length === 0) {
            emailList.innerHTML = `
                <div style="padding:35px;text-align:center;">
                    <i class="fa-solid fa-inbox"></i>
                    <p>Your Gmail inbox is empty.</p>
                </div>
            `;

            selectedEmailId = null;

            clearEmailDetails();
            updateStatistics();
            updateInboxFooter();

            return;
        }

        renderEmailList();

        selectedEmailId = String(emails[0].id);

        selectEmail(selectedEmailId);

        updateStatistics();
        updateInboxFooter();

        showToast(`Loaded ${emails.length} Gmail emails successfully.`);

    } catch (error) {
        console.error("Gmail loading error:", error);

        emailList.innerHTML = `
            <div style="padding:30px;text-align:center;">
                <i class="fa-solid fa-triangle-exclamation"></i>
                <p>Could not connect to the MailMind server.</p>
            </div>
        `;

        showToast("Server connection failed.");
    }
}


// ==========================================
// RENDER EMAIL LIST
// ==========================================

function renderEmailList() {
    if (!emailList) return;

    emailList.innerHTML = "";

    const sortedEmails = getSortedEmails();

    sortedEmails.forEach((email, index) => {
        const article = document.createElement("article");

        article.className = "email-item";

        if (String(email.id) === String(selectedEmailId)) {
            article.classList.add("selected");
        }

        article.dataset.id = email.id;
        article.dataset.category = email.category;
        article.dataset.unread = String(email.unread);

        const senderName = getSenderName(email.sender);
        const avatar = senderName.charAt(0).toUpperCase() || "?";

        const importantTag = email.category === "important"
            ? `<span class="tag important-tag">Important</span>`
            : "";

        const analyzedTag = savedAnalyses[String(email.id)]
            ? `<span class="tag ai-tag">AI Analyzed</span>`
            : "";

        const priorityTag = getPriorityBadge(
            getEmailPriority(email.id)
        );

        const unreadDot = email.unread
            ? `<span class="unread-dot"></span>`
            : "";

        article.innerHTML = `
            <div class="sender-avatar ${getAvatarColor(index)}">
                ${escapeHTML(avatar)}
            </div>

            <div class="email-content">

                <div class="email-heading">
                    <strong>${escapeHTML(senderName)}</strong>
                    <span>${escapeHTML(formatEmailDate(email.date))}</span>
                </div>

                <h4>${escapeHTML(email.subject)}</h4>

                <p>${escapeHTML(email.preview)}</p>

                <div class="email-tags">
                    ${importantTag}
                    ${analyzedTag}
                    ${priorityTag}
                </div>

            </div>

            ${unreadDot}
        `;

        emailList.appendChild(article);
    });

    filterEmails();
}


// ==========================================
// SELECT EMAIL
// ==========================================

function selectEmail(id) {
    selectedEmailId = String(id);

    const email = getSelectedEmail();

    if (!email) return;

    document.querySelectorAll(".email-item").forEach(item => {
        item.classList.toggle(
            "selected",
            String(item.dataset.id) === String(id)
        );
    });

    updateEmailDetails(email);
    displaySavedAnalysis(email.id);
    restoreDraft(email.id);

    if (sendReplyStatus) {
        sendReplyStatus.textContent = "";
    }
}


// ==========================================
// UPDATE EMAIL DETAILS
// ==========================================

function updateEmailDetails(email) {
    const senderName = getSenderName(email.sender);

    document.getElementById("detailSender").textContent = senderName;
    document.getElementById("detailSubject").textContent = email.subject;

    document.getElementById("detailAvatar").textContent =
        senderName.charAt(0).toUpperCase() || "?";

    document.getElementById("summaryText").textContent =
        "Loading saved AI analysis...";

    document.getElementById("actionList").innerHTML = `
        <li>Checking previously saved analysis...</li>
    `;

    document.getElementById("urgencyLevel").textContent = "Loading...";
    document.getElementById("sentimentLevel").textContent = "Loading...";

    replyText.value = "";

    updateCharacterCount();
}


// ==========================================
// CLEAR EMAIL DETAILS
// ==========================================

function clearEmailDetails() {
    document.getElementById("detailSender").textContent =
        "No email selected";

    document.getElementById("detailSubject").textContent = "";
    document.getElementById("detailAvatar").textContent = "?";

    document.getElementById("summaryText").textContent =
        "Connect Gmail and select an email to get started.";

    document.getElementById("actionList").innerHTML = "";

    document.getElementById("urgencyLevel").textContent = "—";
    document.getElementById("sentimentLevel").textContent = "—";

    replyText.value = "";

    updateCharacterCount();

    if (sendReplyStatus) {
        sendReplyStatus.textContent = "";
    }
}


// ==========================================
// DISPLAY SAVED AI ANALYSIS
// ==========================================

function displaySavedAnalysis(emailId) {
    const saved = savedAnalyses[String(emailId)];

    if (!saved) {
        document.getElementById("summaryText").textContent =
            "This email has not been analyzed yet. Click Analyze Email with AI to get started.";

        document.getElementById("actionList").innerHTML = `
            <li>Analyze this email to discover important information.</li>
        `;

        document.getElementById("urgencyLevel").textContent = "Not analyzed";
        document.getElementById("sentimentLevel").textContent = "Not analyzed";

        return;
    }

    updateAnalysisResults(saved.analysis);

    console.log("Restored saved analysis for:", emailId);
}


// ==========================================
// EMAIL FILTERING
// ==========================================

function filterEmails() {
    const filteredEmails = emails.filter(email => {
        const sender = getSenderName(email.sender).toLowerCase();
        const subject = (email.subject || "").toLowerCase();
        const preview = (email.preview || "").toLowerCase();

        const matchesSearch =
            sender.includes(searchQuery) ||
            subject.includes(searchQuery) ||
            preview.includes(searchQuery);

        let matchesFilter = true;

        if (currentFilter === "important") {
            matchesFilter = email.category === "important";
        }

        if (currentFilter === "unread") {
            matchesFilter = email.unread === true;
        }

        return matchesSearch && matchesFilter;
    });

    document.querySelectorAll(".email-item").forEach(item => {
        const visible = filteredEmails.some(
            email => String(email.id) === String(item.dataset.id)
        );

        item.style.display = visible ? "flex" : "none";
    });
}


// ==========================================
// FILTER TABS
// ==========================================

document.querySelectorAll(".filter-tab").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".filter-tab").forEach(tab => {
            tab.classList.remove("active");
        });

        button.classList.add("active");

        currentFilter = button.dataset.filter;

        filterEmails();
    });
});


// ==========================================
// SEARCH
// ==========================================

if (emailSearch) {
    emailSearch.addEventListener("input", event => {
        searchQuery = event.target.value.toLowerCase().trim();
        filterEmails();
    });
}


// ==========================================
// EMAIL CARD CLICK
// ==========================================

if (emailList) {
    emailList.addEventListener("click", event => {
        const card = event.target.closest(".email-item");

        if (!card) return;

        selectEmail(card.dataset.id);
    });
}


// ==========================================
// INBOX FOOTER
// ==========================================

function updateInboxFooter() {
    const footer = document.querySelector(".inbox-footer span");

    if (footer) {
        footer.textContent =
            `Showing ${emails.length} of ${emails.length} loaded emails`;
    }

    const navCount = document.querySelector(".nav-count");

    if (navCount) {
        navCount.textContent = emails.filter(
            email => email.unread
        ).length;
    }
}


// ==========================================
// DASHBOARD STATISTICS
// ==========================================

async function updateStatistics() {
    const statCards = document.querySelectorAll(".stat-card h2");

    if (statCards.length >= 2) {
        statCards[0].textContent = emails.length;

        statCards[1].textContent = emails.filter(
            email => email.unread
        ).length.toString().padStart(2, "0");
    }

    try {
        const response = await fetch("/api/stats");
        const data = await response.json();

        if (data.success && statCards.length >= 4) {
            statCards[2].textContent = data.ai_summaries;

            statCards[3].innerHTML =
                `${(data.time_saved / 60).toFixed(1)} <small>hrs</small>`;
        }

    } catch (error) {
        console.error("Statistics error:", error);
    }
}


// ==========================================
// CURRENT DATE
// ==========================================

function updateCurrentDate() {
    const dateElement = document.getElementById("currentDate");

    if (!dateElement) return;

    const today = new Date();

    dateElement.textContent = today.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}


// ==========================================
// EXTRACT ANALYSIS SECTIONS
// ==========================================

function extractSection(text, heading) {
    const escapedHeading = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const regex = new RegExp(
        escapedHeading +
        "\\s*:\\s*([\\s\\S]*?)(?=\\n\\s*(?:SUMMARY|KEY POINTS|ACTION ITEMS|URGENCY|SENTIMENT)\\s*:|$)",
        "i"
    );

    const match = text.match(regex);

    return match ? match[1].trim() : "";
}


// ==========================================
// UPDATE AI ANALYSIS UI
// ==========================================

function updateAnalysisResults(analysis) {
    const summary = extractSection(analysis, "SUMMARY");
    const actions = extractSection(analysis, "ACTION ITEMS");
    const urgency = extractSection(analysis, "URGENCY");
    const sentiment = extractSection(analysis, "SENTIMENT");

    document.getElementById("summaryText").textContent =
        summary || "Analysis completed successfully.";

    const actionList = document.getElementById("actionList");

    const actionItems = actions
        .split("\n")
        .map(item => item.replace(/^[-•*\d.)\s]+/, "").trim())
        .filter(item => item.length > 0);

    actionList.innerHTML = "";

    if (actionItems.length > 0) {
        actionItems.forEach(item => {
            const li = document.createElement("li");
            li.textContent = item;
            actionList.appendChild(li);
        });
    } else {
        actionList.innerHTML =
            "<li>No specific action items identified.</li>";
    }

    const urgencyElement = document.getElementById("urgencyLevel");

    const urgencyText = urgency || "Not specified";
    const urgencyLower = urgencyText.toLowerCase();

    let urgencyClass = "low";
    let urgencyLabel = "Low";

    if (urgencyLower.includes("high")) {
        urgencyClass = "high";
        urgencyLabel = "High";
    } else if (urgencyLower.includes("medium")) {
        urgencyClass = "medium";
        urgencyLabel = "Medium";
    }

    urgencyElement.className = `urgency ${urgencyClass}`;

    urgencyElement.innerHTML = `
        <i class="fa-solid fa-circle"></i>
        ${urgencyLabel}
    `;

    const sentimentElement = document.getElementById("sentimentLevel");

    const sentimentLower = sentiment.toLowerCase();

    let sentimentLabel = "Neutral";
    let sentimentIcon = "fa-face-meh";

    if (sentimentLower.includes("positive")) {
        sentimentLabel = "Positive";
        sentimentIcon = "fa-face-smile";
    } else if (sentimentLower.includes("negative")) {
        sentimentLabel = "Negative";
        sentimentIcon = "fa-face-frown";
    }

    sentimentElement.innerHTML = `
        <i class="fa-solid ${sentimentIcon}"></i>
        ${sentimentLabel}
    `;
}


// ==========================================
// AI PRIORITY CLASSIFICATION
// ==========================================

async function classifyOneEmail(email) {
    const response = await fetch("/api/prioritize", {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            email: email.body,
            email_id: email.id,
            sender: email.sender,
            subject: email.subject
        })
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(data.error || "Priority classification failed.");
    }

    savedPriorities[String(email.id)] = {
        sender: email.sender,
        subject: email.subject,
        priority: data.priority,
        reason: data.reason
    };

    return data;
}


// ==========================================
// CLASSIFY AND SORT INBOX
// ==========================================

async function classifyInboxEmails() {
    if (isClassifying) return;

    if (emails.length === 0) {
        showToast("There are no emails to classify.");
        return;
    }

    const unclassifiedEmails = emails.filter(
        email => !savedPriorities[String(email.id)]
    );

    if (unclassifiedEmails.length === 0) {
        prioritySortEnabled = true;
        renderEmailList();
        showToast("All emails are already prioritized!");
        return;
    }

    isClassifying = true;

    if (priorityButton) {
        priorityButton.disabled = true;
    }

    let completed = 0;
    let failed = 0;

    const total = unclassifiedEmails.length;

    if (priorityButton) {
        priorityButton.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin"></i>
            Starting...
        `;
    }

    try {
        for (const email of unclassifiedEmails) {
            if (priorityButton) {
                priorityButton.innerHTML = `
                    <i class="fa-solid fa-spinner fa-spin"></i>
                    ${completed + failed + 1}/${total}
                `;
            }

            try {
                await classifyOneEmail(email);
                completed++;
            } catch (error) {
                console.error(
                    "Priority classification failed for:",
                    email.subject,
                    error
                );

                failed++;
            }

            prioritySortEnabled = true;
            renderEmailList();
        }

        showToast(
            `${completed} emails prioritized${failed ? `, ${failed} failed` : ""}.`
        );

    } finally {
        isClassifying = false;

        if (priorityButton) {
            priorityButton.disabled = false;

            priorityButton.innerHTML = `
                <i class="fa-solid fa-bolt"></i>
                Prioritize Inbox
            `;
        }

        prioritySortEnabled = true;
        renderEmailList();

        if (selectedEmailId) {
            selectEmail(selectedEmailId);
        }
    }
}


// ==========================================
// ANALYZE EMAIL WITH GEMINI
// ==========================================

if (analyzeBtn) {
    analyzeBtn.addEventListener("click", async () => {
        const email = getSelectedEmail();

        if (!email) {
            showToast("Please select an email first.");
            return;
        }

        analyzeBtn.disabled = true;

        analyzeBtn.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin"></i>
            Analyzing Email...
        `;

        try {
            const response = await fetch("/api/analyze", {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: email.body,
                    email_id: email.id,
                    sender: email.sender,
                    subject: email.subject
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.error || "Analysis failed.");
            }

            savedAnalyses[String(email.id)] = {
                sender: email.sender,
                subject: email.subject,
                analysis: data.analysis
            };

            updateAnalysisResults(data.analysis);

            renderEmailList();
            updateStatistics();

            showToast("Analysis saved successfully!");

        } catch (error) {
            console.error("AI analysis error:", error);
            showToast(error.message || "Unable to analyze email.");

        } finally {
            analyzeBtn.disabled = false;

            analyzeBtn.innerHTML = `
                <i class="fa-solid fa-wand-magic-sparkles"></i>
                Analyze Email with AI
            `;
        }
    });
}


// ==========================================
// GENERATE SMART REPLY
// ==========================================

if (generateReplyBtn) {
    generateReplyBtn.addEventListener("click", async () => {
        const email = getSelectedEmail();

        if (!email) {
            showToast("Please select an email first.");
            return;
        }

        generateReplyBtn.disabled = true;

        generateReplyBtn.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin"></i>
            Generating...
        `;

        try {
            const response = await fetch("/api/generate-reply", {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: email.body,
                    tone: replyTone.value,
                    length: replyLength.value
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.error || "Reply generation failed.");
            }

            replyText.value = data.reply || "";

            updateCharacterCount();

            showToast("Smart reply generated!");

        } catch (error) {
            console.error("Smart reply error:", error);
            showToast(error.message || "Unable to generate reply.");

        } finally {
            generateReplyBtn.disabled = false;

            generateReplyBtn.innerHTML = `
                <i class="fa-solid fa-wand-magic-sparkles"></i>
                Regenerate
            `;
        }
    });
}


// ==========================================
// SAVE DRAFT
// ==========================================

function saveDraft() {
    const email = getSelectedEmail();

    if (!email) {
        showToast("Select an email before saving a draft.");
        return;
    }

    localStorage.setItem(
        `mailmind_draft_${email.id}`,
        replyText.value
    );

    showToast("Draft saved successfully!");
}


if (saveDraftBtn) {
    saveDraftBtn.addEventListener("click", saveDraft);
}


// ==========================================
// RESTORE DRAFT
// ==========================================

function restoreDraft(emailId) {
    const savedDraft = localStorage.getItem(
        `mailmind_draft_${emailId}`
    );

    replyText.value = savedDraft || "";

    updateCharacterCount();
}


// ==========================================
// CHARACTER COUNT
// ==========================================

function updateCharacterCount() {
    const count = document.getElementById("characterCount");

    if (!count || !replyText) return;

    count.textContent = `${replyText.value.length} characters`;
}


if (replyText) {
    replyText.addEventListener("input", updateCharacterCount);
}


// ==========================================
// SEND REPLY THROUGH GMAIL
// ==========================================

if (sendReplyBtn) {
    sendReplyBtn.addEventListener("click", async () => {
        const email = getSelectedEmail();

        if (!email) {
            showToast("Please select an email first.");
            return;
        }

        const reply = replyText.value.trim();

        if (!reply) {
            showToast("Please write or generate a reply first.");
            replyText.focus();
            return;
        }

        const recipientName = getSenderName(email.sender);

        const confirmed = window.confirm(
            `Are you sure you want to send this reply to ${recipientName}?`
        );

        if (!confirmed) return;

        const originalButtonHTML = sendReplyBtn.innerHTML;

        sendReplyBtn.disabled = true;

        sendReplyBtn.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin"></i>
            Sending...
        `;

        if (sendReplyStatus) {
            sendReplyStatus.textContent =
                "Sending your reply through Gmail...";

            sendReplyStatus.style.color = "#a78bfa";
        }

        try {
            const response = await fetch("/api/send-reply", {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email_id: email.id,
                    reply: reply
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.error || "Gmail could not send your reply."
                );
            }

            localStorage.removeItem(
                `mailmind_draft_${email.id}`
            );

            replyText.value = "";

            updateCharacterCount();

            if (sendReplyStatus) {
                sendReplyStatus.textContent =
                    "✓ Reply sent successfully through Gmail.";

                sendReplyStatus.style.color = "#38c98a";
            }

            showToast("Your reply has been sent successfully!");

        } catch (error) {
            console.error("Send reply error:", error);

            if (sendReplyStatus) {
                sendReplyStatus.textContent =
                    `Unable to send: ${error.message}`;

                sendReplyStatus.style.color = "#ff5c70";
            }

            showToast(error.message || "Unable to send reply.");

        } finally {
            sendReplyBtn.disabled = false;
            sendReplyBtn.innerHTML = originalButtonHTML;
        }
    });

} else {
    console.warn("Send Reply button was not found in dashboard.html.");
}


// ==========================================
// REFRESH GMAIL
// ==========================================

if (refreshBtn) {
    refreshBtn.addEventListener("click", async () => {
        refreshBtn.disabled = true;

        refreshBtn.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin"></i>
            Refreshing
        `;

        currentFilter = "all";
        searchQuery = "";

        if (emailSearch) {
            emailSearch.value = "";
        }

        document.querySelectorAll(".filter-tab").forEach(tab => {
            tab.classList.toggle(
                "active",
                tab.dataset.filter === "all"
            );
        });

        await loadGmailEmails();

        refreshBtn.disabled = false;

        refreshBtn.innerHTML = `
            <i class="fa-solid fa-rotate"></i>
            Refresh
        `;
    });
}


// ==========================================
// GMAIL CONNECTION STATUS
// ==========================================

async function checkGmailStatus() {
    try {
        const response = await fetch("/gmail-status");
        const data = await response.json();

        if (data.connected) {
            if (connectBtn) {
                connectBtn.innerHTML = `
                    <i class="fa-solid fa-circle-check"></i>
                    Gmail Connected
                `;

                connectBtn.classList.add("connected");
            }
        } else {
            if (connectBtn) {
                connectBtn.innerHTML = `
                    Connect Gmail
                    <i class="fa-solid fa-arrow-right"></i>
                `;

                connectBtn.classList.remove("connected");
            }
        }

    } catch (error) {
        console.error("Gmail status error:", error);
    }
}


// ==========================================
// CONNECT GMAIL
// ==========================================

if (connectBtn) {
    connectBtn.addEventListener("click", () => {
        window.location.href = "/connect-gmail";
    });
}


// ==========================================
// INITIALIZE MAILMIND AI
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
    updateCurrentDate();
    updateCharacterCount();
    createPriorityControls();

    await checkGmailStatus();
    await loadGmailEmails();
});
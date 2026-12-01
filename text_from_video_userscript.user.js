// ==UserScript==
// @name         Text from video
// @namespace    http://tampermonkey.net/
// @version      2026-12-01
// @description  Get text from video.
// @author       Iskander Sultanov
// @copyright    (c) 2026 Iskander Sultanov, MIT License
// @homepage     https://github.com/BigIskander/text_from_video_userscript
// @match        https://www.youtube.com/*
// @match        https://www.bilibili.com/*
// @match        https://wetv.vip/*
// @match        https://www.yfsp.tv/*
// @match        https://www.iq.com/*
// @match        https://tv.cctv.com/*
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @require      https://cdn.jsdelivr.net/npm/html2canvas-pro@1.6.4/dist/html2canvas-pro.min.js
// @connect      127.0.0.1
// ==/UserScript==

(function() {
    'use strict';

    // local ocr server settings
    const useOcr = true;
    const serverPort = 3000;
    const ocrLangCode = "ch";
    // default value "ch" is code for Chinese and English languages
    // list of language codes: http://www.paddleocr.ai/main/en/version3.x/algorithm/PP-OCRv5/PP-OCRv5_multi_languages.html#4-supported-languages-and-abbreviations
    const serverURL = "http://127.0.0.1:" + serverPort.toString() + "/recognize";

    // css styles
    var css = `
        :root {
            color-scheme: light dark;
        }
        #sub_userscript_window {
            position: absolute;
            left: 10px;
            top: 10px;
            width: 370px;
            height: 200px;
            border-width: 1px;
            border-style: solid;
            display: flex;
            flex-direction: column;
            z-index: 10000;
            font-size: initial;
            font-family: initial;
            font-weight: initial;
            line-height: 1;
            display: none;
        }
        #sub_userscript_window_top {
            width: 100%;
            border-width: 0px;
            border-bottom-width: 1px;
            border-style: solid;
            text-align: right;
            display: flex;
        }
        #sub_userscript_window_top_left {
            width: 100%;
            text-align: left;
            padding-left: 3px;
            padding-top: 1px;
            cursor: grab;
        }
        #sub_userscript_window_top_right {
            padding-right: 3px;
            padding-left: 3px;
            padding-top: 2px;
            padding-bottom: 4px;
            white-space: nowrap;
        }
        #sub_userscript_window_minimize {
            cursor: pointer;
        }
        #sub_userscript_window_close {
            cursor: pointer;
        }
        #sub_userscript_window_content {
            width: calc(100% - 10px);
            height: calc(100% - 10px);
            overflow: auto;
            padding: 5px;
        }
        .sub_userscript_window_content_a {
            padding-bottom: 5px;
            white-space: nowrap;
        }
        .sub_userscript_window_content_b {
            padding-bottom: 2px;
        }
        .sub_userscript_window_content_c {
            height: 100%;
        }
        #sub_userscript_window_copy, #sub_userscript_window_overlay, #sub_userscript_window_ocr {
            text-decoration: underline;
            cursor: pointer;
        }
        #sub_userscript_window_copy:hover, #sub_userscript_window_overlay:hover, #sub_userscript_window_ocr:hover {
            text-decoration: underline double;
        }
        #sub_userscript_window_copy_i, #sub_userscript_window_overlay_i, #sub_userscript_window_ocr_i {
            margin-left: 5px;
            cursor: pointer;
        }
        #sub_userscript_window_textarea {
            width: calc(100% - 10px);
            height: calc(100% - 10px);
            resize: none;
            font-size: medium;
            padding: 2px 2px 2px 2px;
            border-width: 1px;
            border-style: solid;
            white-space: pre-wrap;
            line-height: 1.5;
        }
        #sub_userscript_window_bottom {
            border-width: 0px;
            border-top-width: 1px;
            border-style: solid;
            padding-right: 3px;
            padding-top: 2px;
            padding-bottom: 4px;
            text-align: right;
        }
        #sub_userscript_window_resize {
            cursor: pointer;
        }
        .sub_userscript_noselect {
             /* no select: https://stackoverflow.com/questions/826782/how-to-disable-text-selection-highlighting */
            -webkit-touch-callout: none; /* iOS Safari */
            -webkit-user-select: none; /* Safari */
            -khtml-user-select: none; /* Konqueror HTML */
            -moz-user-select: none; /* Old versions of Firefox */
            -ms-user-select: none; /* Internet Explorer/Edge */
            user-select: none; /* Non-prefixed version, currently
                                    supported by Chrome, Edge, Opera and Firefox */
        }
        @media (prefers-color-scheme: light) {
            #sub_userscript_window {
                background-color: white;
                color: black;
            }
        }
        @media (prefers-color-scheme: dark) {
            #sub_userscript_window {
                background-color: black;
                color: white;
            }
        }
    `;
    // inject necessary styles
    GM_addStyle(css);

    // add HTML elements
    var mainDiv = document.createElement("div");
    mainDiv.id = "sub_userscript_window";
    const rawHTML = `
        <div id="sub_userscript_window_top">
            <div id="sub_userscript_window_top_left" class="sub_userscript_noselect">Userscript.</div>
            <div id="sub_userscript_window_top_right" class="sub_userscript_noselect">
                [<span id="sub_userscript_window_minimize">--</span>]
                [<span id="sub_userscript_window_close">X</span>]
            </div>
        </div>
        <div id="sub_userscript_window_content" style="display: flex; flex-direction: column;">
            <div class="sub_userscript_window_content_a sub_userscript_noselect">
                <span id="sub_userscript_window_copy">Copy frame to clipboard.</span>
                <em id="sub_userscript_window_copy_i"></em>
            </div>
            <div class="sub_userscript_window_content_a sub_userscript_noselect">
                <span id="sub_userscript_window_overlay">Get sub from overlay.</span>
                <em id="sub_userscript_window_overlay_i"></em>
            </div>
            <div class="sub_userscript_window_content_a sub_userscript_noselect">
                <span id="sub_userscript_window_ocr">Get sub via OCR.</span>
                <em id="sub_userscript_window_ocr_i"></em>
            </div>
            <div class="sub_userscript_window_content_b sub_userscript_noselect">Text:</div>
            <div class="sub_userscript_window_content_c">
                <textarea id="sub_userscript_window_textarea" readonly>
                </textarea>
            </div>
        </div>
        <div id="sub_userscript_window_bottom" class="sub_userscript_noselect">
            [<span id="sub_userscript_window_resize">&lt;=&gt;</span>]
        </div>
    `;
    var policy;
    try {
        // set trusted types if necessary
        policy = trustedTypes.createPolicy("my-policy", {
            createHTML: (string, sink) => string
        });
        const trustedHTML = policy.createHTML(rawHTML);
        mainDiv.innerHTML = trustedHTML;
    } catch(e) {
        // if trusted types not supported
        // console.log(e);
        mainDiv.innerHTML = rawHTML;
    }
    document.body.appendChild(mainDiv);

    // the script
    var is_move = false;
    var is_resize = false;
    var is_minimized = false;
    var offsetX = 0;
    var offsetY = 0;
    var offsetRX = 0;
    var offsetRY = 0;
    const minHeight = 200;
    var prevHeight = 200;
    const minWidth = 350;
    function getXY(e) {
        var x = 0;
        var y = 0;
        switch(e.type) {
            case "touchstart":
                x = e.touches[0].pageX;
                y = e.touches[0].pageY;
                break;
            case "touchmove":
                x = e.changedTouches[0].pageX;
                y = e.changedTouches[0].pageY;
                break;
            default:
                x = e.pageX;
                y = e.pageY;
        }
        return { x: x, y: y };
    }
    function moveOn(e) {
        var win = document.getElementById("sub_userscript_window");
        var rect = win.getBoundingClientRect();
        var xy = getXY(e);
        offsetX = xy.x - rect.x;
        offsetY = xy.y - rect.y;
        is_move = true;
        document.body.classList.add("sub_userscript_noselect");
        document.getElementById("sub_userscript_window_top_left").style.cursor = "grabbing";
    }
    function moveOff() {
        is_move = false;
        document.body.classList.remove("sub_userscript_noselect");
        document.getElementById("sub_userscript_window_top_left").style.cursor = "grab";
    }
    function move(e) {
        if(is_move) {
            var win = document.getElementById("sub_userscript_window");
            var xy = getXY(e);
            var left = (window.scrollX + xy.x - offsetX);
            var top = (window.scrollY + xy.y - offsetY);
            left = left > 0 ? left : 0;
            top = top > 0 ? top : 0;
            win.style.left = left + "px";
            win.style.top = top + "px";
        }
    }
    function resizeOn(e) {
        var win = document.getElementById("sub_userscript_window");
        var rect = win.getBoundingClientRect();
        var xy = getXY(e);
        offsetX = xy.x - rect.x;
        offsetRX = xy.x - rect.x - rect.width;
        offsetRY = xy.y - rect.y - rect.height;
        is_resize = true;
        document.body.classList.add("sub_userscript_noselect");
        document.getElementById("sub_userscript_window_resize").style.cursor = "move";
    }
    function resizeOff() {
        is_resize = false;
        document.body.classList.remove("sub_userscript_noselect");
        document.getElementById("sub_userscript_window_resize").style.cursor = "pointer";
    }
    function resize(e) {
        if(is_resize) {
            var win = document.getElementById("sub_userscript_window");
            var rect = win.getBoundingClientRect();
            var xy = getXY(e);
            var width = xy.x - rect.x - offsetRX;
            var height = xy.y - rect.y - offsetRY;
            width = width < minWidth ? minWidth : width;
            height = height < minHeight ? minHeight : height;
            win.style.width = width + "px";
            win.style.height = height + "px";
        }
    }
    function minimize() {
        var win = document.getElementById("sub_userscript_window");
        var top = document.getElementById("sub_userscript_window_top");
        var content = document.getElementById("sub_userscript_window_content");
        var bottom = document.getElementById("sub_userscript_window_bottom");
        var minim = document.getElementById("sub_userscript_window_minimize");
        if(!is_minimized) {
            prevHeight = win.getBoundingClientRect().height;
            win.style.height = top.getBoundingClientRect().height + "px";
            content.style.display = "none";
            bottom.style.display = "none";
            minim.innerText = "++";
            is_minimized = true;
        } else {
            win.style.height = prevHeight + "px";
            win.style.display = "flex";
            content.style.display = "flex";
            bottom.style.removeProperty("display");
            minim.innerText = "--";
            is_minimized = false;
        }
    }
    function close() {
        var win = document.getElementById("sub_userscript_window");
        var outT = document.getElementById("sub_userscript_window_textarea");
        win.style.display = "none";
        outT.innerText = "";
        clearStatus();
    }
    function openWin() {
        var win = document.getElementById("sub_userscript_window");
        var content = document.getElementById("sub_userscript_window_content");
        var bottom = document.getElementById("sub_userscript_window_bottom");
        var minim = document.getElementById("sub_userscript_window_minimize");
        win.style.display = "flex";
        win.style.height = minHeight + "px";
        win.style.width = minWidth + "px";
        win.style.left = (window.scrollX + 10) + "px";
        win.style.top = (window.scrollY + 10) + "px";
        content.style.display = "flex";
        bottom.style.removeProperty("display");
        minim.textContent = "--";
        is_minimized = false;
    }
    function isVideoPlayPage() {
        if(window.location.href.startsWith("https://www.youtube.com/watch?")) return true;
        if(window.location.href.startsWith("https://www.youtube.com/shorts/")) return true;
        if(window.location.href.startsWith("https://www.bilibili.com/video/")) return true;
        if(window.location.href.startsWith("https://www.bilibili.com/festival/")) return true;
        if(window.location.href.startsWith("https://www.bilibili.com/bangumi/play/")) return true;
        const wetvRegexp = /https:\/\/wetv\.vip\/(.{1,})\/play\//;
        if(wetvRegexp.test(window.location.href)) return true;
        if(window.location.href.startsWith("https://www.yfsp.tv/play/")) return true;
        if(window.location.href.startsWith("https://www.iq.com/play/")) return true;
        const tvCctvRegexp = /(https:\/\/tv\.cctv\.com\/)([0-9]{4}\/[0-9]{2}\/[0-9]{2}\/VIDE.{1,}|live\/cctv.{1,})/;
        if(tvCctvRegexp.test(window.location.href)) return true;
        return false;
    }
    function getVideoFrameItem() {
        const host = window.location.host;
        switch(host) {
            // different elements depending on website
            case "www.youtube.com":
                return document.getElementsByTagName("video")[0];
            case "www.bilibili.com":
                return document.getElementsByTagName("video")[0];
            case "wetv.vip":
                return document.getElementsByTagName("video")[0];
            case "www.yfsp.tv":
                return document.getElementById("video_player");
            case "www.iq.com":
                return document.getElementsByTagName("video")[0];
            case "tv.cctv.com":
                return document.getElementsByTagName("video")[0];
        }
        return null;
    }
    function clearStatus(timeout = 0) {
        if(timeout == 0) {
            // clear copy frame status
            var infoT = document.getElementById("sub_userscript_window_copy_i");
            infoT.innerText = "";
            infoT.removeAttribute("onclick");
            infoT.style.removeProperty("color");
            infoT.style.removeProperty("text-decoration");
            // clear text from overlay status
            var infoT2 = document.getElementById("sub_userscript_window_overlay_i");
            infoT2.innerText = "";
            infoT2.style.removeProperty("color");
            // clear text from ocr status
            var infoT3 = document.getElementById("sub_userscript_window_ocr_i");
            infoT3.innerText = "";
            infoT3.style.removeProperty("color");
        } else {
            setTimeout(() => {
                clearStatus();
            }, timeout);
        }
    }
    function copyFrame() {
        var infoT = document.getElementById("sub_userscript_window_copy_i");
        var videoFrameItem = getVideoFrameItem();
        try {
            if(!videoFrameItem) throw new Error("Not supported.");
            if(!isVideoPlayPage()) throw new Error("No video play page.");
            const elm = videoFrameItem;
            html2canvas(elm, { allowTaint: true }).then(function(canvas) {
                canvas.toBlob(function(blob) {
                    const item = new ClipboardItem({ "image/png": blob });
                    navigator.clipboard.write([item]).then(() => {
                        infoT.style.color = "green";
                        infoT.innerText = "Copied.";
                        clearStatus(3000);
                    }).catch((e) => {
                        // workaround for when rendering image took too long
                        console.log(e);
                        // show retry button
                        infoT.style.color = "red";
                        infoT.innerText = "Failed. Retry?";
                        infoT.style.textDecoration = "underline";
                        infoT.onclick = () => {
                            clearStatus();
                            navigator.clipboard.write([item]).then(() => {
                                infoT.style.color = "green";
                                infoT.innerText = "Copied.";
                                clearStatus(3000);
                            }).catch((e) => {
                                console.log(e);
                                infoT.style.color = "red";
                                infoT.innerText = "Failed.";
                                clearStatus(3000);
                            });
                        };
                    });
                    canvas.remove();
                });
            }).catch((e) => {
                console.log(e);
                infoT.style.color = "red";
                infoT.innerText = "Failed.";
                clearStatus(3000);
            });
        } catch(e) {
            console.log(e);
            infoT.style.color = "red";
            if(!isVideoPlayPage()) infoT.innerText = "No video.";
            else if(!videoFrameItem) infoT.innerText = "Not supported.";
            else infoT.innerText = "Failed.";
            clearStatus(3000);
        }
    }
    async function copyFrameAsync() {
        new Promise((resolve) => {
            copyFrame();
            resolve();
        });
    }
    function getSubOverlayText() {
        const host = window.location.host;
        var text = "";
        var caption;
        const newline = String.fromCharCode(13, 10);
        switch(host) {
            // different elements depending on website
            case "www.youtube.com":
                caption = document.getElementsByClassName("captions-text");
                if(caption.length == 0) return null;
                for(const item of caption) {
                    text = text + item.innerText + newline;
                }
                return text;
            case "www.bilibili.com":
                caption = document.getElementsByClassName("bili-subtitle-x-subtitle-panel-text");
                if(caption.length == 0) return null;
                return caption[0].innerText;
            case "wetv.vip":
                caption = document.getElementsByClassName("text-track");
                if(caption.length == 0) return null;
                return caption[0].innerText;
            case "www.yfsp.tv":
                return null; // not found overlay subtitles in this website
            case "www.iq.com":
                caption = document.getElementsByClassName("subtitle_text");
                if(caption.length == 0) return null;
                return caption[0].innerText;
            case "tv.cctv.com":
                return null; // not found overlay subtitles in this website
        }
        return null;
    }
    function getSubOverlay() {
        var infoT = document.getElementById("sub_userscript_window_overlay_i");
        var outT = document.getElementById("sub_userscript_window_textarea");
        outT.innerText = "";
        if(!isVideoPlayPage()) {
            infoT.style.color = "red";
            infoT.innerText = "No video.";
            clearStatus(3000);
            return;
        }
        var text = getSubOverlayText();
        if(text == null) {
            infoT.style.color = "red";
            infoT.innerText = "No everlay.";
        } else {
            infoT.style.color = "green";
            infoT.innerText = "Got text.";
            try {
                var trustedHTML = policy.createHTML(text);
                outT.innerHTML = trustedHTML;
            } catch(e) {
                // console.log(e);
                outT.innerHTML = text;
            }
        }
        clearStatus(3000);
    }
    function getSubOcr() {
        var infoT = document.getElementById("sub_userscript_window_ocr_i");
        var outT = document.getElementById("sub_userscript_window_textarea");
        outT.innerText = "";
        var videoFrameItem = getVideoFrameItem();
        try {
            if(!videoFrameItem || !useOcr) throw new Error("Not supported.");
            if(!isVideoPlayPage()) throw new Error("No video play page.");
            const elm = videoFrameItem;
            html2canvas(elm, { allowTaint: true }).then(function(canvas) {
                const base64image = canvas.toDataURL();
                canvas.remove();
                GM_xmlhttpRequest({
                    method: "POST",
                    url: serverURL,
                    headers: {
                        "Content-Type": "application/json; charset=UTF-8"
                    },
                    data: JSON.stringify({
                        usePaddleOcr: true,
                        base64image: base64image,
                        lang: ocrLangCode,
                        psmValue: 3,
                        multiline: true
                    }),
                    onload: function(response) {
                        if(response.status != 200) {
                            console.log("Error, server responce status: " + response.status.toString());
                            infoT.style.color = "red";
                            infoT.innerText = "Failed.";
                        } else {
                            var result = JSON.parse(response.responseText);
                            if(result.err != "") {
                                console.log(result.err);
                                infoT.style.color = "red";
                                infoT.innerText = "Failed.";
                            } else {
                                var text = result.data;
                                infoT.style.color = "greeen";
                                infoT.innerText = "Got text.";
                                try {
                                    var trustedHTML = policy.createHTML(text);
                                    outT.innerHTML = trustedHTML;
                                } catch(e) {
                                    // console.log(e);
                                    outT.innerHTML = text;
                                }
                            }
                        }
                        clearStatus(3000);
                    },
                    onerror: function(response) {
                        console.log("Failed to get data from OCR server.");
                        console.log(response);
                        infoT.style.color = "red";
                        infoT.innerText = "Failed.";
                        clearStatus(3000);
                    }
                });
            });
        } catch(e) {
            console.log(e);
            infoT.style.color = "red";
            if(!isVideoPlayPage()) infoT.innerText = "No video.";
            else if(!videoFrameItem || !useOcr) infoT.innerText = "Not supported.";
            else infoT.innerText = "Failed.";
            clearStatus(3000);
        }
    }
    async function getSubOcrAsync() {
        new Promise((resolve) => {
            getSubOcr();
            resolve();
        });
    }

    // add necessary event listeners
    window.addEventListener("mousemove", (e) => {
        move(e);
        resize(e);
    });
     window.addEventListener("touchmove", (e) => {
        move(e);
        resize(e);
    });
    window.addEventListener("mouseup", (e) => {
        moveOff();
        resizeOff();
    });
    window.addEventListener("touchend", (e) => {
        moveOff();
        resizeOff();
    });
    window.addEventListener("touchcancel", (e) => {
        moveOff();
        resizeOff();
    });
    document.getElementById("sub_userscript_window_top_left").addEventListener("mousedown", (e) => {
        moveOn(e);
    });
    document.getElementById("sub_userscript_window_top_left").addEventListener("touchstart", (e) => {
        moveOn(e);
    });
    document.getElementById("sub_userscript_window_minimize").addEventListener("click", (e) => {
        minimize();
    });
    document.getElementById("sub_userscript_window_close").addEventListener("click", (e) => {
        close();
    });
    document.getElementById("sub_userscript_window_resize").addEventListener("mousedown", (e) => {
        resizeOn(e);
    });
    document.getElementById("sub_userscript_window_resize").addEventListener("touchstart", (e) => {
        resizeOn(e);
    });
    document.getElementById("sub_userscript_window_copy").addEventListener("click", (e) => {
        clearStatus();
        if(isVideoPlayPage()) {
            var infoT = document.getElementById("sub_userscript_window_copy_i");
            infoT.style.color = "green";
            infoT.innerText = "Pending...";
            setTimeout(() => {
                copyFrameAsync();
            }, 1000);
        } else {
            copyFrameAsync();
        }
    });
    document.getElementById("sub_userscript_window_overlay").addEventListener("click", (e) => {
        clearStatus();
        getSubOverlay();
    });
    document.getElementById("sub_userscript_window_ocr").addEventListener("click", (e) => {
        clearStatus();
        if(isVideoPlayPage()) {
            var infoT = document.getElementById("sub_userscript_window_ocr_i");
            var outT = document.getElementById("sub_userscript_window_textarea");
            if(useOcr) {
                outT.innerText = "";
                infoT.style.color = "green";
                infoT.innerText = "Pending...";
                setTimeout(() => {
                    getSubOcrAsync();
                }, 1000);
            } else {
                getSubOcrAsync();
            }
        } else {
            getSubOcrAsync();
        }
    });

    // add userscript menu items
    GM_registerMenuCommand("Show userscript window.", () => {
        openWin();
    });
    GM_registerMenuCommand("Copy frame to clipboard.", () => {
        openWin();
        clearStatus();
        if(isVideoPlayPage()) {
            var infoT = document.getElementById("sub_userscript_window_copy_i");
            infoT.style.color = "green";
            infoT.innerText = "Pending...";
            setTimeout(() => {
                copyFrameAsync();
            }, 1000);
        } else {
            copyFrameAsync();
        }
    });
    GM_registerMenuCommand("Get sub from overlay.", () => {
        openWin();
        clearStatus();
        getSubOverlay();
    });
    GM_registerMenuCommand("Get sub via OCR.", () => {
        openWin();
        clearStatus();
        if(isVideoPlayPage()) {
            var infoT = document.getElementById("sub_userscript_window_ocr_i");
            var outT = document.getElementById("sub_userscript_window_textarea");
            if(useOcr) {
                outT.innerText = "";
                infoT.style.color = "green";
                infoT.innerText = "Pending...";
                setTimeout(() => {
                    getSubOcrAsync();
                }, 1000);
            } else {
                getSubOcrAsync();
            }
        } else {
            getSubOcrAsync();
        }
    });
    GM_registerMenuCommand("Close userscript window.", () => {
        close();
    });
})();
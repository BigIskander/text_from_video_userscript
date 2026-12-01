# text_from_video_userscript
[По русски](README_RUS.md)

This userscript allows:
- get subtitles from video (as plain text)
- copy separate frame from video to clipboard (as an image)
- get (recognize) text from video using OCR (in case, OCR server is running in background on the computer).

Supported video services (websites):
- youtube.com
- bilibili.com
- wetv.vip
- yfsp.tv
- iq.com
- tv.cctv.com

This userscript is developed as a tool for foreign language learning. Script allows to easily get and copy text from video. This text then can be used to yeasily find unknown words in the dictionary.

## How to install and set up
1. Install [tampermonkey](https://www.tampermonkey.net) browser extension.
2. Open in browser page with source code of the userscript [by this link](text_from_video_userscript.user.js) and then press **Raw** button. Tampermonkey will offer to install new userscript, press install button.
3. If it is necessary to recognize text in video, OCR (Optical Character Recognition) server is also should be installed. Instruction how to install the server is available [by this link](server/README.md).

## How to use
1. Open in brouser any page with video on one of supported websites.
2. In the browser click tampermonkey extesions icon (button), then in opened menu press **Show userscript window.** button.
3. Inside the broser will be opened small window. Select necessary action in this window. 

    Notes:
    1. before launching actions insede this window it is recommended to pause the video;
    2. this window can be moved, resized, minimized, closed;
    3. to recognize text from video, OCR server shoud be launched on the computer.

### Video demonstration


https://github.com/user-attachments/assets/406ff63f-3eaf-45ce-87c5-b226f6f21b3e


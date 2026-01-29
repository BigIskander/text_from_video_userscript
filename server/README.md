# OCR (optical character recognition) Server
[По русски](README_RUS.md)

This is the server for recognizing text from the image.

This server is developped (intended to be used) as a backend REST API server for userscript located in this repository. 

## How to install and set up
1. Install [python](https://www.python.org) version 3.8.
2. Install dependencies:
    - fastapi:
    ```
    pip install "fastapi[standard]"
    ```
    - paddle OCR:
    ```
    pip install paddlepaddle==3.0.0rc1 -i https://www.paddlepaddle.org.cn/packages/stable/cpu/
    pip install "paddleocr>=2.0.1"
    ```

## How to use
1. Launch the server:
```
python server.py
```
2. Server accepts requests for text recognition from the userscript and returns recognized text back to userscript.

## Notes
1. Instead of this server, you can use the [server](https://hub.docker.com/r/bigiskander/read_subtitles_from_image) working inside docker container.
2. To recognize text from image [PaddleOCR](https://www.paddleocr.ai/main/en/index.html) is used.
3. To implement REST API server [FastAPI](https://fastapi.tiangolo.com) is used.


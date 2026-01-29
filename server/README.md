# OCR (optical character recognition) Server
[In english](README.md)

Это сервер для распознавания текста с изображения.

Этот сервер разработан (предназначен работать) как backend REST API сервер для userscript расположенного в этом репозитории. 

## Как установить и настроить
1. Установить [python](https://www.python.org) версии 3.8.
2. Установить зависимости:
    - fastapi:
    ```
    pip install "fastapi[standard]"
    ```
    - paddle OCR:
    ```
    pip install paddlepaddle==3.0.0rc1 -i https://www.paddlepaddle.org.cn/packages/stable/cpu/
    pip install "paddleocr>=2.0.1"
    ```

## Как использовать
1. Запустить сервер:
```
python server.py
```
2. Сервер принимает запрос на распознавание текста из userscript и возвращает полученный (распознанный текст) обратно в userscript.

## Примечания
1. Вместо данного сервера, в качестве backend сервера так же может быть использован [вот этот сервер](https://hub.docker.com/r/bigiskander/read_subtitles_from_image) работающий внутри docker контейнера.
2. Для распознавания текста с изображения используется [PaddleOCR](https://www.paddleocr.ai/main/en/index.html).
3. Для реализации REST API сервера используется [FastAPI](https://fastapi.tiangolo.com).


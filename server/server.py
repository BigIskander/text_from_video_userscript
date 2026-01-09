import os, base64, uvicorn
from fastapi import FastAPI
from pydantic import BaseModel
from paddleocr import PaddleOCR
# to sort the results
from functools import cmp_to_key

app = FastAPI()

class rcognizeRequest(BaseModel):
    usePaddleOcr: bool # for compatibility only value not used
    base64image: str
    lang: str
    psmValue: int # for compatibility only value not used
    multiline: bool

# is positions or text results one line or not
def is_paddleocr_result_positions_inline(bbox1, bbox2):
    return not (bbox1[0][1][1] > bbox2[0][3][1] or bbox1[0][3][1] < bbox2[0][1][1])

# compare paddle ocr results to sort them
def compare_paddleocr_result_positions(bbox1, bbox2):
    if is_paddleocr_result_positions_inline(bbox1, bbox2):
        return bbox1[0][0][0] - bbox2[0][0][0]
    else:
        return bbox1[0][0][1] - bbox2[0][0][1]

@app.post("/recognize")
def create_item(requestData: rcognizeRequest):
    img_bytes = base64.b64decode(requestData.base64image.split("base64,")[1])
    # recognize text PaddleOCR
    # some parameters
    lang = requestData.lang
    det = requestData.multiline
    # run PaddleOCR and return results
    output = ""
    try:
        ocr = PaddleOCR(use_angle_cls=True, lang=lang)
        result = ocr.ocr(img_bytes, det=det, cls=True)
        for idx in range(len(result)):
            res = result[idx]
            if res:
                if det:
                    res = sorted(res, key=cmp_to_key(compare_paddleocr_result_positions))
                    res = sorted(res, key=cmp_to_key(compare_paddleocr_result_positions))
                    prev = None
                    for line in res:
                        if prev != None:
                            if is_paddleocr_result_positions_inline(line, prev):
                                output = output + "\t" + line[1][0]
                            else:
                                output = output + "\n" + line[1][0]
                        else:
                            output = line[1][0]
                        prev = line
                    output = output + "\n"
                else:
                    for line in res:
                        output = output + line[0] + "\n"
        return { "err": "", "data": str(output) }
    except Exception as e:
        return { "err": str(e), "data": "" }

# serve simple responce
@app.get("/")
def root():
    return "Hello! Everything set here."


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "3000"))
    uvicorn.run(app, host="127.0.0.1", port=port)
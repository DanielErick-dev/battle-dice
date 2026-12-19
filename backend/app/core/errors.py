from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


class AppError(Exception):
    """A refusal the screen knows how to explain: always answered as {"code": ...}."""

    def __init__(self, status: int, code: str) -> None:
        super().__init__(code)
        self.status = status
        self.code = code


def install_error_handler(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def answer(_request: Request, error: AppError) -> JSONResponse:
        return JSONResponse({"code": error.code}, status_code=error.status)

class AppError(Exception):
    status_code = 400
    detail = "请求无效"

    def __init__(self, detail: str | None = None):
        if detail is not None:
            self.detail = detail
        super().__init__(self.detail)


class NotFoundError(AppError):
    status_code = 404
    detail = "资源不存在"


class ConflictError(AppError):
    status_code = 409
    detail = "资源冲突"


class UpstreamServiceError(AppError):
    status_code = 502
    detail = "百炼平台调用失败"


class InvalidModelOutputError(AppError):
    status_code = 502
    detail = "模型输出不符合预期格式"

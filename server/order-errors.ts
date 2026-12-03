export class OrderError extends Error {
  status: number
  code: string
  details?: unknown
  constructor(status: number, code: string, details?: unknown) {
    super(code)
    this.status = status
    this.code = code
    this.details = details
  }
}

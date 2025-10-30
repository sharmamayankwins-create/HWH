export function sendResponse(status: boolean, message: string, data: unknown = null) {
  let response = {
    status,
    message
  }
  if (data) {
    response['data'] = data
  }
  return response
}

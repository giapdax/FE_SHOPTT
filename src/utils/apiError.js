export function getErrorMessage(error) {
  return error instanceof Error ? error.message : 'Unexpected error'
}

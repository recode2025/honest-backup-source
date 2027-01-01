export const drawingTypes = ['pdf', 'jpg', 'jpeg', 'png', 'dwg', 'dxf', 'step', 'stp', 'iges', 'igs', 'stl', 'obj', 'zip']
export const maxDrawingBytes = 20 * 1024 * 1024

export function validDrawings(files: { name: string; size?: number }[]) {
  return files.length <= 5 && files.every(f => f.size && f.name.length <= 200 && f.name.includes('.') &&
    drawingTypes.includes(f.name.split('.').at(-1)?.toLowerCase() || '')) &&
    files.reduce((total, file) => total + (file.size || 0), 0) <= maxDrawingBytes
}

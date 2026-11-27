// 走势图里每个库一条线，颜色按库在 config 里的位置固定（隐藏某些库时其余的不变色）。
const LIBRARY_COLORS = [
  '#2a78d6',
  '#eb6834',
  '#1baf7a',
  '#eda100',
  '#e87ba4',
  '#008300',
  '#6250d6',
  '#e34948',
  '#0e9fb3',
  '#8a5a2b',
  '#6b7280',
]

/** 超出调色板长度后循环；新一代库另用虚线区分，所以不只靠颜色。 */
export function libraryColor(index: number): string {
  return LIBRARY_COLORS[index % LIBRARY_COLORS.length]
}

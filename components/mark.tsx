const marks: Record<string, string> = {
  DC: 'dc',
  Marvel: 'marvel',
  'BOOM! Studios': 'boom',
  'Image Comics': 'image',
  'Dark Horse': 'dark-horse',
  IDW: 'idw',
}
export function Mark({ name }: { name: string }) {
  const file = marks[name]
  return (
    <span className={'pub-mark mark-' + (file || name.toLowerCase().replace(/\W+/g, '-'))}>
      {file ? <img src={'/marks/' + file + '.webp'} alt="" /> : name}
    </span>
  )
}

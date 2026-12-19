import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

function licenses() {
  const notices = [
    'react',
    'react-dom',
    'lucide-react',
    'write-excel-file',
    'fflate',
    '@supabase/supabase-js',
    '@fontsource-variable/fraunces',
    '@fontsource-variable/dm-sans',
  ].map(
    (pkg) =>
      pkg + '\n' + readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'),
  )
  notices.push(
    'Fluent Emoji\n' +
      notices[0]
        .slice(6)
        .replace(
          'Copyright (c) Meta Platforms, Inc. and affiliates.',
          'Copyright (c) Microsoft Corporation.\nCopyright (c) 2023 LobeHub.',
        ),
  )
  return {
    name: 'bundle-licenses',
    transformIndexHtml(html) {
      return html.replace(
        '</body>',
        '<!--\n' + notices.join('\n\n') + '\n-->\n</body>',
      )
    },
  }
}

export default defineConfig({ plugins: [viteSingleFile(), licenses()] })

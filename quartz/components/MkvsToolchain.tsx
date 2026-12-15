import { scriptOnly } from "./mkvs-shared"
import script from "./mkvs-toolchain.inline"

// Ссылка на папку остаётся доступной и без скрипта.
export default scriptOnly("MkvsToolchain", script)

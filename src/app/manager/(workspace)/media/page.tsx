import { Library } from '@/components/admin/Media'
import { Title } from '@/components/admin/Workspace'

export default function MediaPage() {
  return <>
    <Title title="素材库" subtitle="官网图片与产品实拍。上传的图片会自动转为 WebP 格式。" />
    <div className="admin-card media-panel"><Library /></div>
  </>
}

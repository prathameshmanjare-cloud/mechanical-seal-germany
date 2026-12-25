// Information page: hero with photo, topic cards where the page has subpages, the page copy and related links.
import CmsHero from './CmsHero'
import Guide from './Guide'
import PageGuide from './PageGuide'
import TopicCards, { TopicLinks } from './TopicCards'
import { introOf, topicTexts } from '../../lib/content'

export default function InfoTemplate({ page, content }) {
  return (
    <div className="pg-body" data-page={page.id}>
      <CmsHero page={page} lead={introOf(content)} />
      <div className="spr pg-flow">
        <TopicCards page={page} texts={topicTexts(content)} title={`Explore ${page.title}`} />
        {content?.guide && <Guide blocks={content.guide} />}
        {content ? <PageGuide page={page} content={content} links={<TopicLinks page={page} />} /> : <div className="skel skel--text" aria-busy="true" />}
      </div>
    </div>
  )
}

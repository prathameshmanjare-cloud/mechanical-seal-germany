// Contact page (P202): blue room with the direct contacts and the enquiry form, then the topics and the page copy.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'
import PageGuide from './PageGuide'
import QuoteForm from './QuoteForm'
import TopicCards from './TopicCards'
import { company } from '../../data'
import { introOf, topicTexts } from '../../lib/content'
import { loadPageContent, pageById } from '../../lib/site'
import './spring.css'
import './page.css'

export default function ContactTemplate({ page, content }) {
  // The only page below Contact is "Request Support"; its own topics are what visitors choose from.
  const support = pageById(page.children[0])
  const [topics, setTopics] = useState(null)
  useEffect(() => {
    let live = true
    loadPageContent(support.id).then((c) => live && setTopics(c)).catch(() => {})
    return () => { live = false }
  }, [support.id])
  return (
    <div className="spr" data-page={page.id}>
      <section className="spr-hero pg-contact">
        <div className="spr-wrap">
          <div className="spr-hero__text">
            <nav aria-label="Breadcrumb"><Link to="/">Home</Link><span> / <span aria-current="page">{page.title}</span></span></nav>
            <h1>{page.title}</h1>
            <p>{introOf(content)}</p>
            <ul>
              <li><a href={`tel:${company.phone.replace(/\s/g, '')}`}><i aria-hidden="true"><Phone size={20} /></i><span><span>Call us</span><strong>{company.phone}</strong></span></a></li>
              <li><a href={`mailto:${company.email}`}><i aria-hidden="true"><Mail size={20} /></i><span><span>Write to us</span><strong>{company.email}</strong></span></a></li>
              <li><i aria-hidden="true"><MapPin size={20} /></i><span><span>{company.operator}</span><strong>{company.street}, {company.city}</strong></span></li>
            </ul>
          </div>
          <QuoteForm />
        </div>
      </section>
      <TopicCards page={support} texts={topicTexts(topics)} title="What do you need?" />
      {content && <PageGuide page={page} content={content} />}
    </div>
  )
}

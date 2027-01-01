import { defineEventHandler } from 'h3'
import { publishedNews } from '../modules/news'

export default defineEventHandler(() => publishedNews())

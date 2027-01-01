import { defineEventHandler } from 'h3'
import { headerMock } from '../../mocks/header'

import { siteData } from '../../modules/site'

export default defineEventHandler(async () => process.env.DATABASE_URL ? (await siteData()).header : headerMock)

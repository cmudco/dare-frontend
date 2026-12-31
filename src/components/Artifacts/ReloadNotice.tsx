import Notice from './Notice'

/** For what this tab cannot show: its files are gone, or DARE is newer by now. */
const ReloadNotice = () => (
  <Notice
    text='This could not be shown.'
    onRetry={() => window.location.reload()}
    retryLabel='Reload the page'
    className='h-full justify-center p-8'
  />
)

export default ReloadNotice

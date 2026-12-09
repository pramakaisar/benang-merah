/* Connects the Benang Merah reader to the wiki it runs on.
 * Machine output is read from BenangMerah:<set>.
 * Human changes are read from and saved to BenangMerah:<set>/edits,
 * so each change is a normal page revision with an author and a summary. */
( function () {
	function raw( title ) {
		return fetch( mw.util.getUrl( title, { action: 'raw', ctype: 'application/json' } ), { cache: 'no-store' } )
			.then( function ( r ) { return r.ok ? r.json() : null; } );
	}
	function start( el ) {
		var set = el.getAttribute( 'data-set' );
		var dataPage = 'BenangMerah:' + set;
		var editsPage = dataPage + '/edits';
		raw( dataPage ).then( function ( data ) {
			if ( !data ) {
				el.textContent = mw.msg( 'benangmerah-missing', set );
				return;
			}
			window.BenangMerah.mount( el, {
				data: data,
				lang: mw.config.get( 'wgUserLanguage' ) === 'id' ? 'id' : 'en',
				editor: mw.user.getName() || 'anonymous',
				entryUrl: function ( e ) { return e.page ? mw.util.getUrl( e.page ) : null; },
				loadEdits: function () {
					return raw( editsPage ).then( function ( d ) { return d && d.edits || []; } );
				},
				saveEdits: function ( edits, summary ) {
					return new mw.Api().postWithToken( 'csrf', {
						action: 'edit', title: editsPage, contentmodel: 'json',
						text: JSON.stringify( { edits: edits }, null, 1 ), summary: summary
					} ).then( function () {
						mw.notify( summary, { title: 'Benang Merah', type: 'success' } );
					}, function ( code ) {
						mw.notify( 'Not saved (' + code + '). Log in to change groups.', { type: 'error' } );
					} );
				}
			} );
		} );
	}
	mw.hook( 'wikipage.content' ).add( function ( $content ) {
		$content.find( '.benangmerah-mount' ).each( function () {
			if ( !this.getAttribute( 'data-started' ) ) {
				this.setAttribute( 'data-started', '1' );
				start( this );
			}
		} );
	} );
}() );

<?php
namespace MediaWiki\Extension\BenangMerah;

use MediaWiki\Html\Html;
use MediaWiki\MediaWikiServices;
use MediaWiki\SpecialPage\SpecialPage;
use MediaWiki\Title\Title;

/**
 * Special:BenangMerah          lists the sets of entries that have been built
 * Special:BenangMerah/<Name>   shows the reader for one set
 *
 * A set lives in two ordinary wiki pages, so history, diffs, undo, watchlists
 * and page protection all work with no extra code:
 *   BenangMerah:<Name>         groups proposed by the machine (written by the builder)
 *   BenangMerah:<Name>/edits   changes made by people (written from the reader)
 */
class SpecialBenangMerah extends SpecialPage {
	public function __construct() {
		parent::__construct( 'BenangMerah' );
	}

	public function execute( $sub ) {
		$this->setHeaders();
		$out = $this->getOutput();
		if ( $sub !== null && $sub !== '' ) {
			$title = Title::makeTitleSafe( NS_BENANGMERAH, $sub );
			if ( !$title || !$title->exists() ) {
				$out->addWikiMsg( 'benangmerah-missing', wfEscapeWikiText( $sub ) );
				return;
			}
			$out->setPageTitle( $this->msg( 'benangmerah' )->text() . ': ' . $title->getText() );
			$out->addModules( [ 'ext.benangMerah' ] );
			$out->addHTML( Hooks::mountPoint( $title->getText() ) );
			return;
		}
		$dbr = MediaWikiServices::getInstance()->getConnectionProvider()->getReplicaDatabase();
		$rows = $dbr->newSelectQueryBuilder()
			->select( 'page_title' )->from( 'page' )
			->where( [ 'page_namespace' => NS_BENANGMERAH ] )
			->orderBy( 'page_title' )->limit( 500 )
			->caller( __METHOD__ )->fetchFieldValues();
		$items = '';
		foreach ( $rows as $name ) {
			if ( strpos( $name, '/' ) !== false ) {
				continue;
			}
			$label = str_replace( '_', ' ', $name );
			$items .= Html::rawElement( 'li', [], $this->getLinkRenderer()->makeKnownLink(
				$this->getPageTitle( $name ), $label ) );
		}
		if ( $items === '' ) {
			$out->addWikiMsg( 'benangmerah-none' );
			return;
		}
		$out->addWikiMsg( 'benangmerah-list-intro' );
		$out->addHTML( Html::rawElement( 'ul', [], $items ) );
	}

	protected function getGroupName() {
		return 'wiki';
	}
}

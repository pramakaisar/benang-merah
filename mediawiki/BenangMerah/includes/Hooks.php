<?php
namespace MediaWiki\Extension\BenangMerah;

use MediaWiki\Hook\ParserFirstCallInitHook;
use MediaWiki\Html\Html;

class Hooks implements ParserFirstCallInitHook {
	/** Registers <benangmerah set="Name" /> so the reader can sit on any wiki page. */
	public function onParserFirstCallInit( $parser ) {
		$parser->setHook( 'benangmerah', static function ( $input, array $args, $parser ) {
			$parser->getOutput()->addModules( [ 'ext.benangMerah' ] );
			return self::mountPoint( $args['set'] ?? '' );
		} );
	}

	public static function mountPoint( string $set ): string {
		return Html::element( 'div', [ 'class' => 'benangmerah-mount', 'data-set' => $set ] );
	}
}

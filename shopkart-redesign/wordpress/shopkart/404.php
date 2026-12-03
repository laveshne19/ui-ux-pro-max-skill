<?php
/**
 * 404 page.
 *
 * @package shopkart
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

get_header();
?>
<div class="wrap page404">
	<h1><mark>404</mark></h1>
	<h2 style="font-size:2rem"><?php esc_html_e( 'This page took a different charger.', 'shopkart' ); ?></h2>
	<p class="lede" style="margin-inline:auto"><?php esc_html_e( 'The page you want is not here. Try the shop or search for what you need.', 'shopkart' ); ?></p>
	<div class="cta-row" style="justify-content:center">
		<a class="btn btn-ink" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Back to home', 'shopkart' ); ?></a>
		<button class="btn btn-line" type="button" data-open="search"><?php esc_html_e( 'Search gadgets', 'shopkart' ); ?></button>
	</div>
</div>
<?php
get_footer();

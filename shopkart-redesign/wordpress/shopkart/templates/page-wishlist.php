<?php
/**
 * Template Name: Shop Kart Wishlist
 *
 * @package shopkart
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

get_header();
while ( have_posts() ) :
	the_post();
	sk_breadcrumbs( array( array( __( 'Home', 'shopkart' ), home_url( '/' ) ), array( get_the_title(), '' ) ) );
	?>
	<div class="wrap page-head"><h1 id="h1"><?php the_title(); ?></h1><p class="lede"><?php esc_html_e( 'Saved on this device.', 'shopkart' ); ?></p></div>
	<div class="wrap sec-tight"><div id="wishPage" data-wish-page><noscript><p><?php esc_html_e( 'Turn on JavaScript to see your saved products.', 'shopkart' ); ?></p></noscript></div></div>
	<?php
endwhile;
get_footer();

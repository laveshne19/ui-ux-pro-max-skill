<?php
/**
 * Generic page, including the WooCommerce cart, checkout and account pages.
 *
 * @package shopkart
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

get_header();

while ( have_posts() ) :
	the_post();
	$is_wc = function_exists( 'is_woocommerce' ) && ( is_cart() || is_checkout() || is_account_page() );
	sk_breadcrumbs( array( array( __( 'Home', 'shopkart' ), home_url( '/' ) ), array( get_the_title(), '' ) ) );
	?>
	<div class="wrap page-head"><h1 id="h1"><?php the_title(); ?></h1></div>
	<div class="wrap sec-tight">
		<div class="<?php echo $is_wc ? 'sk-wc' : 'prose'; ?>">
			<?php the_content(); ?>
		</div>
	</div>
	<?php
endwhile;

get_footer();

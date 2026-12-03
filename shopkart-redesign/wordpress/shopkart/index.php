<?php
/**
 * Fallback template (blog posts, non-product search).
 *
 * @package shopkart
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

get_header();
?>
<div class="wrap page-head"><h1 id="h1"><?php echo is_search() ? esc_html( sprintf( __( 'Results for “%s”', 'shopkart' ), get_search_query() ) ) : esc_html__( 'Latest', 'shopkart' ); ?></h1></div>
<div class="wrap sec-tight"><div class="prose">
	<?php if ( have_posts() ) : ?>
		<?php while ( have_posts() ) : the_post(); ?>
			<article>
				<h2><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h2>
				<?php the_excerpt(); ?>
			</article>
		<?php endwhile; ?>
		<?php the_posts_pagination(); ?>
	<?php else : ?>
		<p><?php esc_html_e( 'Nothing found.', 'shopkart' ); ?></p>
		<p><a class="btn btn-ink" href="<?php echo esc_url( function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'shop' ) : home_url( '/' ) ); ?>"><?php esc_html_e( 'Browse products', 'shopkart' ); ?></a></p>
	<?php endif; ?>
</div></div>
<?php
get_footer();
